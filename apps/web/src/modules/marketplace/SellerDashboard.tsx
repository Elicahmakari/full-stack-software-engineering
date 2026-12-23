import { useCallback, useEffect, useState } from "react";
import type { FormEvent } from "react";

import type {
  StoreDto,
  ProductDto,
} from "@platform/shared";

import { apiFetch, getApiErrorMessage } from "../../core/api";

interface Community {
  _id: string;
  name: string;
  description: string;
  type: string;
}

interface SellerOrder {
  _id: string;
  buyer: {
    _id: string;
    name?: string;
    email?: string;
  } | string;
  items: {
    product: string;
    title: string;
    unitPriceCents: number;
    quantity: number;
  }[];
  totalCents: number;
  currency: string;
  reference: string;
  status: string;
  createdAt: string;
}

interface ProductForm {
  title: string;
  description: string;
  price: string;
  stock: string;
}

const emptyProductForm: ProductForm = {
  title: "",
  description: "",
  price: "",
  stock: "0",
};

function money(cents: number): string {
  return new Intl.NumberFormat("en-KE", {
    style: "currency",
    currency: "KES",
  }).format(cents / 100);
}

function SellerDashboard() {
  const [communities, setCommunities] = useState<Community[]>([]);
  const [stores, setStores] = useState<StoreDto[]>([]);
  const [selectedStoreId, setSelectedStoreId] = useState("");
  const [products, setProducts] = useState<ProductDto[]>([]);
  const [orders, setOrders] = useState<SellerOrder[]>([]);

  const [storeName, setStoreName] = useState("");
  const [communityId, setCommunityId] = useState("");
  const [productForm, setProductForm] =
    useState<ProductForm>(emptyProductForm);

  const [editingProductId, setEditingProductId] =
    useState<string | null>(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const loadSellerData = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const [communityResponse, storeResponse] = await Promise.all([
        apiFetch("/api/communities"),
        apiFetch("/api/marketplace/stores/mine"),
      ]);

      if (!communityResponse.ok) {
        throw new Error(
          await getApiErrorMessage(
            communityResponse,
            "Could not load communities.",
          ),
        );
      }

      if (!storeResponse.ok) {
        throw new Error(
          await getApiErrorMessage(
            storeResponse,
            "Could not load your stores.",
          ),
        );
      }

      const communityData: Community[] =
        await communityResponse.json();

      const storeData: StoreDto[] =
        await storeResponse.json();

      setCommunities(communityData);
      setStores(storeData);

      if (storeData.length > 0) {
        setSelectedStoreId((current) => {
          if (current && storeData.some((store) => store._id === current)) {
            return current;
          }

          return storeData[0]._id;
        });
      } else {
        setSelectedStoreId("");
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not load seller information.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  const loadStoreDetails = useCallback(async (storeId: string) => {
    if (!storeId) {
      setProducts([]);
      setOrders([]);
      return;
    }

    try {
      setError("");

      const [productResponse, orderResponse] = await Promise.all([
        apiFetch(
          `/api/marketplace/stores/${storeId}/products/mine`,
        ),
        apiFetch(
          `/api/marketplace/stores/${storeId}/orders`,
        ),
      ]);

      if (!productResponse.ok) {
        throw new Error(
          await getApiErrorMessage(
            productResponse,
            "Could not load your products.",
          ),
        );
      }

      if (!orderResponse.ok) {
        throw new Error(
          await getApiErrorMessage(
            orderResponse,
            "Could not load store orders.",
          ),
        );
      }

      const productData: ProductDto[] =
        await productResponse.json();

      const orderData: SellerOrder[] =
        await orderResponse.json();

      setProducts(productData);
      setOrders(orderData);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not load store details.",
      );
    }
  }, []);

  useEffect(() => {
    void loadSellerData();
  }, [loadSellerData]);

  useEffect(() => {
    void loadStoreDetails(selectedStoreId);
  }, [selectedStoreId, loadStoreDetails]);

  async function createStore(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    try {
      setSaving(true);
      setError("");
      setMessage("");

      const response = await apiFetch(
        "/api/marketplace/stores",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            name: storeName.trim(),
            community: communityId,
          }),
        },
      );

      if (!response.ok) {
        throw new Error(
          await getApiErrorMessage(
            response,
            "Could not create your store.",
          ),
        );
      }

      const createdStore: StoreDto = await response.json();

      setStoreName("");
      setCommunityId("");
      setMessage("Your store was created successfully.");

      await loadSellerData();
      setSelectedStoreId(createdStore._id);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not create your store.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function saveProduct(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!selectedStoreId) {
      setError("Create or select a store first.");
      return;
    }

    const price = Number(productForm.price);
    const stock = Number(productForm.stock);

    if (!Number.isFinite(price) || price <= 0) {
      setError("Enter a valid product price.");
      return;
    }

    if (
      !Number.isSafeInteger(Math.round(price * 100)) ||
      !Number.isSafeInteger(stock) ||
      stock < 0
    ) {
      setError("Enter a valid price and stock quantity.");
      return;
    }

    try {
      setSaving(true);
      setError("");
      setMessage("");

      const payload = {
        title: productForm.title.trim(),
        description: productForm.description.trim(),
        priceCents: Math.round(price * 100),
        stock,
      };

      const url = editingProductId
        ? `/api/marketplace/products/${editingProductId}`
        : `/api/marketplace/stores/${selectedStoreId}/products`;

      const response = await apiFetch(url, {
        method: editingProductId ? "PATCH" : "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        throw new Error(
          await getApiErrorMessage(
            response,
            "Could not save the product.",
          ),
        );
      }

      setProductForm(emptyProductForm);
      setEditingProductId(null);
      setMessage(
        editingProductId
          ? "Product updated successfully."
          : "Product added successfully.",
      );

      await loadStoreDetails(selectedStoreId);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not save the product.",
      );
    } finally {
      setSaving(false);
    }
  }

  function startEditing(product: ProductDto) {
    setEditingProductId(product._id);

    setProductForm({
      title: product.title,
      description: product.description,
      price: (product.priceCents / 100).toFixed(2),
      stock: String(product.stock),
    });

    setError("");
    setMessage("");
  }

  function cancelEditing() {
    setEditingProductId(null);
    setProductForm(emptyProductForm);
  }

  async function deleteProduct(productId: string) {
    if (!window.confirm("Delete this product permanently?")) {
      return;
    }

    try {
      setError("");
      setMessage("");

      const response = await apiFetch(
        `/api/marketplace/products/${productId}`,
        { method: "DELETE" },
      );

      if (!response.ok) {
        throw new Error(
          await getApiErrorMessage(
            response,
            "Could not delete the product.",
          ),
        );
      }

      setMessage("Product deleted successfully.");

      if (editingProductId === productId) {
        cancelEditing();
      }

      await loadStoreDetails(selectedStoreId);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not delete the product.",
      );
    }
  }

  async function fulfilOrder(orderId: string) {
    try {
      setError("");
      setMessage("");

      const response = await apiFetch(
        `/api/marketplace/orders/${orderId}/fulfil`,
        { method: "POST" },
      );

      if (!response.ok) {
        throw new Error(
          await getApiErrorMessage(
            response,
            "Could not fulfil this order.",
          ),
        );
      }

      setMessage("Order marked as fulfilled.");
      await loadStoreDetails(selectedStoreId);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not fulfil this order.",
      );
    }
  }

  if (loading) {
    return <p>Loading seller dashboard...</p>;
  }

  return (
    <section className="seller-dashboard">
      <h2>Seller dashboard</h2>

      <p>
        Create your store, manage products, and process customer
        orders.
      </p>

      {error && <p role="alert">{error}</p>}
      {message && <p role="status">{message}</p>}

      <section>
        <h3>Create a store</h3>

        <form onSubmit={createStore}>
          <label htmlFor="seller-store-name">
            Store name
          </label>
          <input
            id="seller-store-name"
            value={storeName}
            onChange={(event) => setStoreName(event.target.value)}
            minLength={2}
            maxLength={120}
            required
          />

          <label htmlFor="seller-community">
            Community
          </label>
          <select
            id="seller-community"
            value={communityId}
            onChange={(event) => setCommunityId(event.target.value)}
            required
          >
            <option value="">Choose a community</option>

            {communities.map((community) => (
              <option key={community._id} value={community._id}>
                {community.name}
              </option>
            ))}
          </select>

          <button type="submit" disabled={saving}>
            {saving ? "Creating..." : "Create store"}
          </button>
        </form>

        <p>
          You must be a member of the selected community to create
          a store.
        </p>
      </section>

      <hr />

      <section>
        <h3>Your stores</h3>

        {stores.length === 0 ? (
          <p>You have not created a store yet.</p>
        ) : (
          <>
            <label htmlFor="seller-store-select">
              Select a store
            </label>

            <select
              id="seller-store-select"
              value={selectedStoreId}
              onChange={(event) =>
                setSelectedStoreId(event.target.value)
              }
            >
              {stores.map((store) => (
                <option key={store._id} value={store._id}>
                  {store.name}
                </option>
              ))}
            </select>
          </>
        )}
      </section>

      {selectedStoreId && (
        <>
          <hr />

          <section>
            <h3>
              {editingProductId ? "Edit product" : "Add a product"}
            </h3>

            <form onSubmit={saveProduct}>
              <label htmlFor="seller-product-title">
                Product title
              </label>
              <input
                id="seller-product-title"
                value={productForm.title}
                onChange={(event) =>
                  setProductForm({
                    ...productForm,
                    title: event.target.value,
                  })
                }
                minLength={2}
                maxLength={160}
                required
              />

              <label htmlFor="seller-product-description">
                Description
              </label>
              <textarea
                id="seller-product-description"
                value={productForm.description}
                onChange={(event) =>
                  setProductForm({
                    ...productForm,
                    description: event.target.value,
                  })
                }
                minLength={5}
                maxLength={3000}
                required
              />

              <label htmlFor="seller-product-price">
                Price (KES)
              </label>
              <input
                id="seller-product-price"
                type="number"
                min="0.01"
                step="0.01"
                value={productForm.price}
                onChange={(event) =>
                  setProductForm({
                    ...productForm,
                    price: event.target.value,
                  })
                }
                required
              />

              <label htmlFor="seller-product-stock">
                Available stock
              </label>
              <input
                id="seller-product-stock"
                type="number"
                min="0"
                step="1"
                value={productForm.stock}
                onChange={(event) =>
                  setProductForm({
                    ...productForm,
                    stock: event.target.value,
                  })
                }
                required
              />

              <button type="submit" disabled={saving}>
                {saving
                  ? "Saving..."
                  : editingProductId
                    ? "Update product"
                    : "Add product"}
              </button>

              {editingProductId && (
                <button type="button" onClick={cancelEditing}>
                  Cancel editing
                </button>
              )}
            </form>
          </section>

          <hr />

          <section>
            <h3>Your products</h3>

            {products.length === 0 ? (
              <p>This store has no products yet.</p>
            ) : (
              <div>
                {products.map((product) => (
                  <article key={product._id}>
                    <h4>{product.title}</h4>
                    <p>{product.description}</p>
                    <p>Price: {money(product.priceCents)}</p>
                    <p>Stock: {product.stock}</p>
                    <p>
                      Status:{" "}
                      {product.active ? "Active" : "Inactive"}
                    </p>

                    <button
                      type="button"
                      onClick={() => startEditing(product)}
                    >
                      Edit
                    </button>

                    <button
                      type="button"
                      onClick={() => void deleteProduct(product._id)}
                    >
                      Delete
                    </button>
                  </article>
                ))}
              </div>
            )}
          </section>

          <hr />

          <section>
            <h3>Customer orders</h3>

            {orders.length === 0 ? (
              <p>No customer orders for this store yet.</p>
            ) : (
              <div>
                {orders.map((order) => (
                  <article key={order._id}>
                    <h4>Order {order.reference}</h4>

                    <p>
                      Buyer:{" "}
                      {typeof order.buyer === "string"
                        ? order.buyer
                        : order.buyer.name || order.buyer.email}
                    </p>

                    <p>Total: {money(order.totalCents)}</p>
                    <p>Status: {order.status}</p>

                    <ul>
                      {order.items.map((item, index) => (
                        <li key={`${item.product}-${index}`}>
                          {item.title} × {item.quantity} —{" "}
                          {money(
                            item.unitPriceCents * item.quantity,
                          )}
                        </li>
                      ))}
                    </ul>

                    {order.status === "paid" && (
                      <button
                        type="button"
                        onClick={() => void fulfilOrder(order._id)}
                      >
                        Mark as fulfilled
                      </button>
                    )}
                  </article>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </section>
  );
}

export default SellerDashboard;