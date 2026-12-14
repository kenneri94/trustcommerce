
export interface Category {
    id: number;
    name: string;
    slug: string;
    description: string;
}

export interface ProductImage {
    id: number;
    image: string;
    alt_text: string;
    is_primary: boolean;
    sort_order: number;
}

export interface Product {
    id: number;
    name: string;
    slug: string;
    sku: string;
    brand: string;
    description: string;
    category: Category;
    price: string;
    stock_quantity: number;
    is_available: boolean;
    images: ProductImage[];
    created_at: string;
}
