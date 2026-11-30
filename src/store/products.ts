import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { products as sampleProducts, type Product } from '../data/products'

type ProductState = {
  products: Product[]
  addProduct: (product: Product) => void
  removeProduct: (productId: string) => void
}

export const useProductStore = create<ProductState>()(
  persist(
    (set) => ({
      products: sampleProducts,
      addProduct: (product) => set((state) => ({ products: [product, ...state.products] })),
      removeProduct: (productId) =>
        set((state) => ({ products: state.products.filter((product) => product.id !== productId) })),
    }),
    { name: 'campusloop-products' },
  ),
)
