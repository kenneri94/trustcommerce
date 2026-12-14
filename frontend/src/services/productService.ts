
import { apiRequest } from "./api";

import type {
    Product,
    Category
} from "../types/product";


export const getProducts = async (): Promise<Product[]> => {
    return apiRequest<Product[]>("products/");
};


export const getProduct = async (
    slug: string
): Promise<Product> => {
    return apiRequest<Product>(`products/${slug}/`);
};


export const getCategories = async (): Promise<Category[]> => {
    return apiRequest<Category[]>("categories/");
};


export const searchProducts = async (
    query: string
): Promise<Product[]> => {
    return apiRequest<Product[]>(
        `products/?search=${encodeURIComponent(query)}`
    );
};
