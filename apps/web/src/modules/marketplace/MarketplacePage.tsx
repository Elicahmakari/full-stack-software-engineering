
import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";

import SellerDashboard from "./SellerDashboard";

import type { ProductDto } from "@platform/shared";
import { apiFetch, getApiErrorMessage } from "../../core/api";

interface CartItem {
  product: ProductDto;
  quantity: number;
}

interface CheckoutResponse {
  orderId: string;
  reference: string;
  authorizationUrl: string;
  accessCode: string;
  totalCents: number;
  currency: string;
  status: string;
}

function getStoreId(product: ProductDto): string {
  return typeof product.store === "string"
    ? product.store
    : product.store._id;
}

function getStoreName(product: ProductDto): string {
  return typeof product.store === "string"
    ? "Marketplace store"
    : product.store.name || "Marketplace store";
}

function formatPrice(priceCents: number): string {
  return new Intl.NumberFormat("en-KE", {
    style: "currency",
    currency: "KES",
  }).format(priceCents / 100);
}

function MarketplacePage() {
  const [products, setProducts] = useState<ProductDto[]>([]);
  const [search, setSearch] = useState("");
  const [cart, setCart] = useState<CartItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [checkingOut, setCheckingOut] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    let active = true;

    const timeout = window.setTimeout(async () => {
      try {
        setLoading(true);
        setError("");

        const query = search.trim()
          ? `?search=${encodeURIComponent(search.trim())}`
          : "";

        const response = await apiFetch(
          `/api/marketplace/products${query}`,
        );

        if (!response.ok) {
          throw new Error(
            await getApiErrorMessage(
              response,
              "Could not load marketplace products.",
            ),
          );
        }

        const data: ProductDto[] = await response.json();

        if (active) {
          setProducts(data);
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Could not load marketplace products.",
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }, 300);

    return () => {
      active = false;
      window.clearTimeout(timeout);
    };
  }, [search]);

  const cartTotal = useMemo(
    () =>
      cart.reduce(
        (total, item) =>
          total + item.product.priceCents * item.quantity,
        0,
      ),
    [cart],
  );

  const cartStoreId = cart.length
    ? getStoreId(cart[0].product)
    : null;

  function addToCart(product: ProductDto) {
    setError("");
    setMessage("");

    if (product.stock < 1) {
      setError("This product is currently out of stock.");
      return;
    }

    const productStoreId = getStoreId(product);

    if (cartStoreId && cartStoreId !== productStoreId) {
      setError(
        "Checkout supports one store per order. Clear your cart before adding products from another store.",
      );
      return;
    }

    setCart((current) => {
      const existing = current.find(
        (item) => item.product._id === product._id,
      );

      if (existing) {
        return current.map((item) =>
          item.product._id === product._id
            ? {
                ...item,
                quantity: Math.min(
                  item.quantity + 1,
                  product.stock,
                ),
              }
            : item,
        );
      }

      return [...current, { product, quantity: 1 }];
    });

    setMessage(`${product.title} added to your cart.`);
  }

  function updateQuantity(productId: string, quantity: number) {
    setCart((current) =>
      current
        .map((item) =>
          item.product._id === productId
            ? {
                ...item,
                quantity: Math.min(
                  Math.max(1, quantity),
                  item.product.stock,
                ),
              }
            : item,
        )
        .filter((item) => item.product.stock > 0),
    );
  }

  function removeFromCart(productId: string) {
    setCart((current) =>
      current.filter((item) => item.product._id !== productId),
    );
  }

  async function handleCheckout(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!cart.length || !cartStoreId) {
      setError("Your cart is empty.");
      return;
    }

    try {
      setCheckingOut(true);
      setError("");
      setMessage("");

      const response = await apiFetch("/api/marketplace/orders", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          storeId: cartStoreId,
          items: cart.map((item) => ({
            productId: item.product._id,
            quantity: item.quantity,
          })),
        }),
      });

      if (!response.ok) {
        throw new Error(
          await getApiErrorMessage(
            response,
            "Checkout could not be started.",
          ),
        );
      }

      const result: CheckoutResponse = await response.json();

      if (!result.authorizationUrl) {
        throw new Error(
          "The payment provider did not return a checkout link.",
        );
      }

      window.location.assign(result.authorizationUrl);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Checkout could not be started.",
      );
      setCheckingOut(false);
    }
  }

  return (
    <main className="page-container">
      <section className="page-header">
        <div>
          <h1>Marketplace</h1>
          <p>
            Discover products offered by stores in your community.
          </p>
        </div>
      </section>

      {error && (
        <div className="error-message" role="alert">
          {error}
        </div>
      )}

      {message && (
        <div className="success-message" role="status">
          {message}
        </div>
      )}

      <section className="marketplace-search">
        <label htmlFor="marketplace-search">
          Search products
        </label>
        <input
          id="marketplace-search"
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search by product name or description..."
        />
      </section>

      <div className="marketplace-layout">
        <section className="marketplace-products">
          <h2>Available products</h2>

          {loading && <p>Loading products...</p>}

          {!loading && !error && products.length === 0 && (
            <p>
              No products found. Try another search term.
            </p>
          )}

          <div className="product-grid">
            {products.map((product) => (
              <article className="product-card" key={product._id}>
                <div className="product-card-content">
                  <h3>{product.title}</h3>

                  <p>{product.description}</p>

                  <p className="product-store">
                    Store: {getStoreName(product)}
                  </p>

                  <strong className="product-price">
                    {formatPrice(product.priceCents)}
                  </strong>

                  <p>
                    {product.stock > 0
                      ? `${product.stock} available`
                      : "Out of stock"}
                  </p>

                  <button
                    type="button"
                    onClick={() => addToCart(product)}
                    disabled={product.stock < 1}
                  >
                    Add to cart
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>

        <aside className="marketplace-cart">
          <h2>Your shopping cart</h2>

          {cart.length === 0 ? (
            <p>Your cart is empty.</p>
          ) : (
            <>
              {cart.map((item) => (
                <div
                  className="cart-item"
                  key={item.product._id}
                >
                  <h3>{item.product.title}</h3>

                  <p>
                    {formatPrice(item.product.priceCents)} each
                  </p>

                  <label>
                    Quantity
                    <input
                      type="number"
                      min="1"
                      max={item.product.stock}
                      value={item.quantity}
                      onChange={(event) =>
                        updateQuantity(
                          item.product._id,
                          Number(event.target.value),
                        )
                      }
                    />
                  </label>

                  <p>
                    Subtotal:{" "}
                    {formatPrice(
                      item.product.priceCents * item.quantity,
                    )}
                  </p>

                  <button
                    type="button"
                    onClick={() =>
                      removeFromCart(item.product._id)
                    }
                  >
                    Remove
                  </button>
                </div>
              ))}

              <hr />

              <h3>
                Total: {formatPrice(cartTotal)}
              </h3>

              <form onSubmit={handleCheckout}>
                <button
                  type="submit"
                  disabled={checkingOut || cart.length === 0}
                >
                  {checkingOut
                    ? "Preparing checkout..."
                    : "Proceed to payment"}
                </button>
              </form>

              <button
                type="button"
                onClick={() => {
                  setCart([]);
                  setError("");
                  setMessage("Your cart has been cleared.");
                }}
              >
                Clear cart
              </button>

              <p className="checkout-note">
                You will be redirected to Paystack to complete
                payment. Your order is marked as paid only after
                the payment webhook is verified.
              </p>
            </>
          )}
        </aside>
      </div>

      <SellerDashboard />
    </main>
  );
}

export default MarketplacePage;
