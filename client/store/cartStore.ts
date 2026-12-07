// // store/cartStore.ts

// 'use client';

// import { create } from 'zustand';
// import { persist } from 'zustand/middleware';
// import {
//   addToCartApi,
//   getCart,
//   removeCartItemApi,
//   syncCartApi,
//   updateCartItemApi,
//   clearCartApi,
// } from '@/lib/cartApi';
// import type { CartItem, CartProduct } from '@/types/cart.types';
// import { useAuthStore } from './auth.store';
// import axios from 'axios';

// interface CartState {
//   cartItems: CartItem[];
//   loading: boolean;

//   fetchCart: () => Promise<void>;
//   addToCart: (product: CartProduct, quantity?: number) => Promise<void>;
//   increaseQty: (itemId: string) => Promise<void>;
//   decreaseQty: (itemId: string) => Promise<void>;
//   removeItem: (itemId: string) => Promise<void>;
//   clearCart: () => Promise<void>;
//   syncCartAfterLogin: () => Promise<{success: boolean; message: string | null; }>;

//   subtotal: () => number;
//   totalItems: () => number;
// }

// // const { token } = useAuthStore.getState();

// export const useCartStore = create<CartState>()(
//   persist(
//     (set, get) => ({
//       cartItems: [],
//       loading: false,

//       fetchCart: async () => {
//         try {
//           set({ loading: true });
//           const data = await getCart();

//           set({
//             cartItems: data.data?.items || [],
//           });
//         } catch (error) {
//           console.error('Failed to fetch cart:', error);
//         } finally {
//           set({ loading: false });
//         }
//       },

//       addToCart: async (product, quantity = 1) => {
//         try {
//           // const token = localStorage.getItem('token');
//           const { token } = useAuthStore.getState();

//           if (!token) {
//             const existing = get().cartItems.find(
//               (item) => item.productId === product.id
//             );

//             if (existing) {
//               set({
//                 cartItems: get().cartItems.map((item) =>
//                   item.productId === product.id
//                     ? {
//                       ...item,
//                       quantity: item.quantity + quantity,
//                     }
//                     : item
//                 ),
//               });
//             } else {
//               set({
//                 cartItems: [
//                   ...get().cartItems,
//                   {
//                     id: crypto.randomUUID(),
//                     cartId: '',
//                     productId: product.id,
//                     quantity,
//                     product,
//                   },
//                 ],
//               });
//             }

//             return;
//           }

//           await addToCartApi(product.id, quantity);
//           await get().fetchCart();
//         } catch (error) {
//           console.error('Failed to add item:', error);
//         }
//       },

//       increaseQty: async (itemId) => {
//         const item = get().cartItems.find((item) => item.id === itemId);

//         if (!item) return;

//         try {
//           // const token = localStorage.getItem('token');
//           const { token } = useAuthStore.getState();

//           if (!token) {
//             set({
//               cartItems: get().cartItems.map((cartItem) =>
//                 cartItem.id === itemId
//                   ? {
//                     ...cartItem,
//                     quantity: cartItem.quantity + 1,
//                   }
//                   : cartItem
//               ),
//             });

//             return;
//           }

//           await updateCartItemApi(itemId, item.quantity + 1);

//           await get().fetchCart();
//         } catch (error) {
//           console.error(error);
//         }
//       },

//       decreaseQty: async (itemId) => {
//         const item = get().cartItems.find((item) => item.id === itemId);

//         if (!item) return;

//         try {
//           // const token = localStorage.getItem('token');
//           const { token } = useAuthStore.getState();

//           if (!token) {
//             if (item.quantity <= 1) {
//               set({
//                 cartItems: get().cartItems.filter(
//                   (cartItem) => cartItem.id !== itemId
//                 ),
//               });
//             } else {
//               set({
//                 cartItems: get().cartItems.map((cartItem) =>
//                   cartItem.id === itemId
//                     ? {
//                       ...cartItem,
//                       quantity: cartItem.quantity - 1,
//                     }
//                     : cartItem
//                 ),
//               });
//             }

//             return;
//           }

//           if (item.quantity <= 1) {
//             await removeCartItemApi(itemId);
//           } else {
//             await updateCartItemApi(itemId, item.quantity - 1);
//           }

//           await get().fetchCart();
//         } catch (error) {
//           console.error(error);
//         }
//       },

//       removeItem: async (itemId) => {
//         try {
//           // const token = localStorage.getItem('token');
//           const { token } = useAuthStore.getState();

//           if (!token) {
//             set({
//               cartItems: get().cartItems.filter((item) => item.id !== itemId),
//             });
//             return;
//           }

//           await removeCartItemApi(itemId);
//           await get().fetchCart();
//         } catch (error) {
//           console.error('Failed to remove item:', error);
//         }
//       },

//       clearCart: async () => {
//         try {
//           set({ loading: true });
//           const { token } = useAuthStore.getState();
//           if (!token) {
//             set({
//               cartItems: [],
//               loading: false,
//             });
//             return;
//           }
//           await clearCartApi();

//           set({
//             cartItems: [],
//           });
//         } catch (error) {
//           console.error(error);
//         } finally {
//           set({ loading: false });
//         }
//       },

//       syncCartAfterLogin: async () => {
//         // const token = localStorage.getItem('token');
//         const { token } = useAuthStore.getState();

//         if (!token) return{
//             success: false,
//             message: "You are not authenticated.",
//           };

//         const localItems = get().cartItems.map((item) => ({
//           productId: item.productId,
//           quantity: item.quantity,
//         }));

//         // Nothing to sync
//         if (localItems.length === 0) {
//           await get().fetchCart();
//           return {
//             success: true,
//             message: null,
//           };
//         }

//         try {
//           set({ loading: true });

//           // Send guest cart to backend
//           await syncCartApi(localItems);

//           // Clear local guest cart
//           set({
//             cartItems: [],
//           });

//           // Fetch merged database cart
//           await get().fetchCart();
          
//           return {
//             success: true,
//             message: null,
//           };
//         } catch (error) {
//           console.error('Cart synchronization failed:', error);
//           let message = "We couldn't synchronize your cart.";
//           if (axios.isAxiosError(error)) {
//             message =
//               error.response?.data?.message ||
//               'Some items could not be added to your cart.';
//           }

//           return {
//             success: false,
//             message,
//           };
//         } finally {
//           set({ loading: false });
//         }
//       },

//       subtotal: () => {
//         //TODO: CHEK HERE item.product.price
//         return get().cartItems.reduce(
//           (sum, item) => sum + Number(item.product.price) * item.quantity,
//           0
//         );
//       },

//       totalItems: () => {
//         return get().cartItems.reduce((sum, item) => sum + item.quantity, 0);
//       },
//     }),
//     {
//       name: 'guest-cart',
//     }
//   )
// );
















// store/cartStore.ts

'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  addToCartApi,
  getCart,
  removeCartItemApi,
  syncCartApi,
  updateCartItemApi,
  clearCartApi,
} from '@/lib/cartApi';
import type { CartItem, CartProduct } from '@/types/cart.types';
import { useAuthStore } from './auth.store';
import axios from 'axios';

interface CartState {
  cartItems: CartItem[];
  guestItems: CartItem[];
  loading: boolean;

  fetchCart: () => Promise<void>;
  addToCart: (product: CartProduct, quantity?: number) => Promise<void>;
  increaseQty: (itemId: string) => Promise<void>;
  decreaseQty: (itemId: string) => Promise<void>;
  removeItem: (itemId: string) => Promise<void>;
  clearCart: () => Promise<void>;
  syncCartAfterLogin: () => Promise<{success: boolean; message: string | null; }>;

  subtotal: () => number;
  totalItems: () => number;
}

// const { token, sessionVersion: actionVersion } = useAuthStore.getState();

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      cartItems: [],
      guestItems: [],
      loading: false,

      fetchCart: async () => {
        const { token, sessionVersion } = useAuthStore.getState();
        if (!token) return;
        try {
          set({ loading: true });
          const data = await getCart();
          if (useAuthStore.getState().sessionVersion !== sessionVersion) return;

          set({
            cartItems: data.data?.items || [],
          });
        } catch (error) {
          console.error('Failed to fetch cart:', error);
        } finally {
          set({ loading: false });
        }
      },

      addToCart: async (product, quantity = 1) => {
        try {
          // const token = localStorage.getItem('token');
          const { token, sessionVersion: actionVersion } = useAuthStore.getState();

          if (!token) {
            const existing = get().cartItems.find(
              (item) => item.productId === product.id
            );

            if (existing) {
              set({
                cartItems: get().cartItems.map((item) =>
                  item.productId === product.id
                    ? {
                      ...item,
                      quantity: item.quantity + quantity,
                    }
                    : item
                ),
              });
            } else {
              set({
                cartItems: [
                  ...get().cartItems,
                  {
                    id: crypto.randomUUID(),
                    cartId: '',
                    productId: product.id,
                    quantity,
                    product,
                  },
                ],
              });
            }

            return;
          }

          await addToCartApi(product.id, quantity);
          if (useAuthStore.getState().sessionVersion === actionVersion) await get().fetchCart();
        } catch (error) {
          console.error('Failed to add item:', error);
        }
      },

      increaseQty: async (itemId) => {
        const item = get().cartItems.find((item) => item.id === itemId);

        if (!item) return;

        try {
          // const token = localStorage.getItem('token');
          const { token, sessionVersion: actionVersion } = useAuthStore.getState();

          if (!token) {
            set({
              cartItems: get().cartItems.map((cartItem) =>
                cartItem.id === itemId
                  ? {
                    ...cartItem,
                    quantity: cartItem.quantity + 1,
                  }
                  : cartItem
              ),
            });

            return;
          }

          await updateCartItemApi(itemId, item.quantity + 1);

          if (useAuthStore.getState().sessionVersion === actionVersion) await get().fetchCart();
        } catch (error) {
          console.error(error);
        }
      },

      decreaseQty: async (itemId) => {
        const item = get().cartItems.find((item) => item.id === itemId);

        if (!item) return;

        try {
          // const token = localStorage.getItem('token');
          const { token, sessionVersion: actionVersion } = useAuthStore.getState();

          if (!token) {
            if (item.quantity <= 1) {
              set({
                cartItems: get().cartItems.filter(
                  (cartItem) => cartItem.id !== itemId
                ),
              });
            } else {
              set({
                cartItems: get().cartItems.map((cartItem) =>
                  cartItem.id === itemId
                    ? {
                      ...cartItem,
                      quantity: cartItem.quantity - 1,
                    }
                    : cartItem
                ),
              });
            }

            return;
          }

          if (item.quantity <= 1) {
            await removeCartItemApi(itemId);
          } else {
            await updateCartItemApi(itemId, item.quantity - 1);
          }

          if (useAuthStore.getState().sessionVersion === actionVersion) await get().fetchCart();
        } catch (error) {
          console.error(error);
        }
      },

      removeItem: async (itemId) => {
        try {
          // const token = localStorage.getItem('token');
          const { token, sessionVersion: actionVersion } = useAuthStore.getState();

          if (!token) {
            set({
              cartItems: get().cartItems.filter((item) => item.id !== itemId),
            });
            return;
          }

          await removeCartItemApi(itemId);
          if (useAuthStore.getState().sessionVersion === actionVersion) await get().fetchCart();
        } catch (error) {
          console.error('Failed to remove item:', error);
        }
      },

      clearCart: async () => {
        try {
          set({ loading: true });
          const { token } = useAuthStore.getState();
          if (!token) {
            set({
              cartItems: [],
              loading: false,
            });
            return;
          }
          const version = useAuthStore.getState().sessionVersion;
          await clearCartApi();
          if (useAuthStore.getState().sessionVersion !== version) return;

          set({
            cartItems: [],
          });
        } catch (error) {
          console.error(error);
        } finally {
          set({ loading: false });
        }
      },

      syncCartAfterLogin: async () => {
        // const token = localStorage.getItem('token');
        const { token } = useAuthStore.getState();

        if (!token) return{
            success: false,
            message: "You are not authenticated.",
          };

        const sessionVersion = useAuthStore.getState().sessionVersion;
        const localItems = get().guestItems.map((item) => ({
          productId: item.productId,
          quantity: item.quantity,
        }));

        // Nothing to sync
        if (localItems.length === 0) {
          await get().fetchCart();
          return {
            success: true,
            message: null,
          };
        }

        try {
          set({ loading: true });

          // Send guest cart to backend
          await syncCartApi(localItems);
          if (useAuthStore.getState().sessionVersion !== sessionVersion) return { success: false, message: "Session changed." };

          // Clear local guest cart
          set({
            guestItems: [],
            cartItems: [],
          });

          // Fetch merged database cart
          await get().fetchCart();
          
          return {
            success: true,
            message: null,
          };
        } catch (error) {
          console.error('Cart synchronization failed:', error);
          let message = "We couldn't synchronize your cart.";
          if (axios.isAxiosError(error)) {
            message =
              error.response?.data?.message ||
              'Some items could not be added to your cart.';
          }

          return {
            success: false,
            message,
          };
        } finally {
          set({ loading: false });
        }
      },

      subtotal: () => {
        //TODO: CHEK HERE item.product.price
        return get().cartItems.reduce(
          (sum, item) => sum + Number(item.product.price) * item.quantity,
          0
        );
      },

      totalItems: () => {
        return get().cartItems.reduce((sum, item) => sum + item.quantity, 0);
      },
    }),
    {
      name: 'guest-cart',
      version: 1,
      partialize: (state) => ({ guestItems: state.guestItems }),
      migrate: (persisted) => {
        const old = persisted as { cartItems?: CartItem[] } | undefined;
        return { guestItems: (old?.cartItems ?? []).filter(item => item.cartId === '') };
      },
      merge: (persisted, current) => {
        const saved = persisted as { guestItems?: CartItem[] } | undefined;
        const guestItems = saved?.guestItems ?? [];
        return { ...current, guestItems, cartItems: guestItems };
      },
    }
  )
);


// Only guest changes are persisted; authenticated items are never persisted.
useCartStore.subscribe((state, previous) => {
  if (!useAuthStore.getState().token && state.cartItems !== previous.cartItems &&
      state.cartItems !== state.guestItems) {
    useCartStore.setState({ guestItems: state.cartItems });
  }
});
useAuthStore.subscribe((state, previous) => {
  if (state.sessionVersion !== previous.sessionVersion ||
      state.storeUser?.id !== previous.storeUser?.id) {
    const cart = useCartStore.getState();
    useCartStore.setState({ cartItems: state.token ? [] : cart.guestItems, loading: false });
    // Explicit login already calls syncCartAfterLogin; restoration fetches here.
    if (state.token && !state.initialized) void cart.fetchCart();
  }
});
