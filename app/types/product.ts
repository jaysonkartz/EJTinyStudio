export interface ProductImageRow {
  id: number;
  product_id: number;
  image_url: string | null;
  public_id?: string | null;
  sort_order: number;
  is_cover: boolean;
}

export interface ProductVariant {
  id?: number;
  product_id: number;
  variation_name: string;
  variation_name_ch?: string;
  price: number;  
  weight?: string;
  stock_quantity: number;
  image_url?: string;
  is_default?: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface Product {
  id: number;
  "Item Code": string;
  Product: string;
  Category: string;
  weight: string;
  UOM: string;
  Country: string;
  Product_CH?: string;
  Description?: string | null;
  Description_CH?: string | null;
  description?: string | null;
  description_ch?: string | null;
  Category_CH?: string;
  Country_CH?: string;
  Variation?: string;
  Variation_CH?: string;
  price: number;
  uom: string;
  stock_quantity: number;
  image_url?: string;
  public_id?: string;
  product_images?: ProductImageRow[];
  variants?: ProductVariant[];
}

export interface ProductGroup {
  groupKey: string;
  title: string;
  products: Product[];
  category: string;
  category_ch?: string;
  /** Raw `products.Category` id, used to match Shop by category filters. */
  categoryId: string;
}

export interface SelectedProduct {
  product: Product;
  quantity: number;
}

export interface SelectedOptions {
  [groupKey: string]: {
    variation?: string;
    countryId?: string;
    weight?: string;
  };
}

export interface Country {
  id: number;
  country: string;
  chineseName: string;
}

export interface CountryMap {
  [key: string]: {
    name: string;
    chineseName: string;
  };
}

export interface OrderDetails {
  orderId: number;
  customerName: string;
  totalAmount: number;

  items: Array<{
    productName: string;
    quantity: number;
    price: number;
    variation?: string | null;
    country?: string | null;
    weight?: string | null;
  }>;
}
