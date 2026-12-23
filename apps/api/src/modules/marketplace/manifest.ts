export const marketplaceManifest = {
  id: 'marketplace',
  name: 'Marketplace',
  version: '1.0.0',

  events: [
    'order.paid',
  ],

  permissions: [
    'marketplace:read',
    'marketplace:store:manage',
    'marketplace:product:manage',
    'marketplace:checkout',
    'marketplace:orders:read',
    'marketplace:orders:fulfil',
  ],
} as const;