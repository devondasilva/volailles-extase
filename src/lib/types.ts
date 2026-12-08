export type Product = {
  id: string;
  name: string;
  slug: string;
  description: string;
  category: string;
  price: number;
  promoPrice: number | null;
  unit: string;
  stock: number | null;
  imageUrl: string | null;
  isActive: boolean;
  isFeatured: boolean;
  sortOrder: number;
  createdAt: Date;
  updatedAt: Date;
};

export type Order = {
  id: string;
  reference: string;
  customerName: string;
  phone: string;
  email: string | null;
  address: string;
  deliveryMode: string;
  note: string | null;
  subtotal: number;
  deliveryFee: number;
  total: number;
  status: string;
  paymentMethod: string;
  paymentStatus: string;
  transactionId: string | null;
  paidAt: Date | null;
  courierId: string | null;
  pickedUpAt: Date | null;
  deliveredAt: Date | null;
  deliveryCode: string;
  createdAt: Date;
  updatedAt: Date;
};

export type Courier = {
  id: string;
  name: string;
  phone: string;
  pinHash: string;
  isActive: boolean;
  createdAt: Date;
};

export type Notification = {
  id: string;
  orderId: string;
  event: string;
  channel: string;
  status: string;
  detail: string | null;
  createdAt: Date;
};

export type OrderItem = {
  id: string;
  orderId: string;
  productId: string | null;
  productName: string;
  unitPrice: number;
  quantity: number;
  total: number;
};

export type Promotion = {
  id: string;
  title: string;
  subtitle: string | null;
  imageUrl: string | null;
  ctaLabel: string | null;
  ctaLink: string | null;
  placement: string;
  isActive: boolean;
  startsAt: Date | null;
  endsAt: Date | null;
  priority: number;
  createdAt: Date;
  updatedAt: Date;
};

export type Setting = {
  id: number;
  deliveryFee: number;
  phone1: string;
  phone2: string;
  whatsapp: string;
  address: string;
  deliveryZones: string;
  acceptCashOnDelivery: boolean;
  rccm: string;
  ifu: string;
  adminPasswordHash: string | null;
  authSecret: string;
  vapidPublic: string | null;
  vapidPrivate: string | null;
  updatedAt: Date;
};

/** Paramètres sans le mot de passe : ce qui peut être envoyé au navigateur */
export type PublicSetting = Omit<Setting, "adminPasswordHash" | "authSecret" | "vapidPrivate">;
