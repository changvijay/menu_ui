import { createContext, useContext, useReducer, useEffect, useState, useCallback } from 'react';
import { useAuth } from './AuthContext';
import { tenantSettingsApi, addressApi, DEFAULT_TENANT_SETTINGS, isDeliveryConfigured } from '../services/apiService';
import { haversineKm, roundKm } from '../utils/geo';

// Round to paise the same way the backend does (MidpointRounding.AwayFromZero for positive amounts).
const round2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;

const CartContext = createContext();

// Cart actions
const CART_ACTIONS = {
  ADD_ITEM: 'ADD_ITEM',
  REMOVE_ITEM: 'REMOVE_ITEM',
  UPDATE_QUANTITY: 'UPDATE_QUANTITY',
  CLEAR_CART: 'CLEAR_CART',
  SET_TABLE_ID: 'SET_TABLE_ID',
  SET_DELIVERY_MODE: 'SET_DELIVERY_MODE',
  SET_NOTES: 'SET_NOTES',
  HYDRATE: 'HYDRATE',
  SET_FOOD_QUANTITY: 'SET_FOOD_QUANTITY',
};

// Cart reducer
const cartReducer = (state, action) => {
  switch (action.type) {
    case CART_ACTIONS.ADD_ITEM: {
      const { item, quantity } = action.payload;
      const existingItemIndex = state.items.findIndex(
        cartItem => cartItem.foodItemId === item.id
      );

      if (existingItemIndex > -1) {
        // Update existing item quantity (new object; keep subtotal in sync for totals/GST)
        const updatedItems = state.items.map((ci, i) => {
          if (i !== existingItemIndex) return ci;
          const newQty = ci.quantity + quantity;
          return { ...ci, quantity: newQty, subtotal: ci.unitPrice * newQty };
        });
        return { ...state, items: updatedItems };
      } else {
        // Add new item
        const newItem = {
          foodItemId: item.id,
          name: item.name,
          quantity,
          unitPrice: item.price,
          image: item.image,
          subtotal: item.price * quantity,
        };
        return { ...state, items: [...state.items, newItem] };
      }
    }

    case CART_ACTIONS.UPDATE_QUANTITY: {
      const { itemIndex, quantity } = action.payload;
      if (quantity <= 0) {
        return {
          ...state,
          items: state.items.filter((_, index) => index !== itemIndex),
        };
      }

      // New objects (no in-place mutation) so memoized consumers see the change
      const updatedItems = state.items.map((ci, i) =>
        i === itemIndex ? { ...ci, quantity, subtotal: ci.unitPrice * quantity } : ci
      );
      return { ...state, items: updatedItems };
    }

    // Set the quantity of a menu item by its id: 0 removes it, a new item is added.
    case CART_ACTIONS.SET_FOOD_QUANTITY: {
      const { item, quantity } = action.payload;
      const exists = state.items.some((ci) => ci.foodItemId === item.id);
      if (quantity <= 0) {
        return exists ? { ...state, items: state.items.filter((ci) => ci.foodItemId !== item.id) } : state;
      }
      if (exists) {
        return {
          ...state,
          items: state.items.map((ci) =>
            ci.foodItemId === item.id ? { ...ci, quantity, subtotal: ci.unitPrice * quantity } : ci
          ),
        };
      }
      return {
        ...state,
        items: [
          ...state.items,
          {
            foodItemId: item.id,
            name: item.name,
            quantity,
            unitPrice: item.price,
            image: item.image,
            subtotal: item.price * quantity,
          },
        ],
      };
    }

    case CART_ACTIONS.REMOVE_ITEM: {
      const { itemIndex } = action.payload;
      return {
        ...state,
        items: state.items.filter((_, index) => index !== itemIndex),
      };
    }

    case CART_ACTIONS.CLEAR_CART:
      return {
        ...state,
        items: [],
        notes: '',
      };

    case CART_ACTIONS.SET_TABLE_ID:
      return { ...state, tableId: action.payload };

    case CART_ACTIONS.SET_DELIVERY_MODE:
      return { ...state, deliveryMode: action.payload };

    case CART_ACTIONS.SET_NOTES:
      return { ...state, notes: action.payload };

    case CART_ACTIONS.HYDRATE:
      return { ...action.payload };

    default:
      return state;
  }
};

// Initial state
const initialState = {
  items: [],
  tableId: null,
  deliveryMode: 'dinein',
  notes: '',
};

// Cart Provider
export const CartProvider = ({ children }) => {
  // Load the saved cart synchronously as the initial state. (Loading it in an effect raced with the
  // persist effect: under StrictMode the empty initial cart was written back before the reload.)
  const [cart, dispatch] = useReducer(cartReducer, initialState, (init) => {
    try {
      const parsedCart = JSON.parse(localStorage.getItem('menu_cart') || 'null');
      if (parsedCart && Array.isArray(parsedCart.items)) return { ...init, ...parsedCart };
    } catch (error) {
      console.error('Error loading cart from localStorage:', error);
    }
    return init;
  });

  // Persist cart to localStorage
  useEffect(() => {
    try {
      localStorage.setItem('menu_cart', JSON.stringify(cart));
    } catch (error) {
      console.error('Error saving cart to localStorage:', error);
    }
  }, [cart]);
  // Tenant settings: GST % (added on top), GSTIN, allowed service types
  const { tenantId, token } = useAuth();
  const [settings, setSettings] = useState(DEFAULT_TENANT_SETTINGS);
  // Don't "correct" the chosen service type until the real settings have arrived (or failed to load)
  const [settingsLoaded, setSettingsLoaded] = useState(false);
  const deliveryConfigured = isDeliveryConfigured(settings);
  // Delivery is only offered once the restaurant has set its location + radius
  const offered = settings.serviceTypes.filter((t) => t !== 'delivery' || deliveryConfigured);
  const serviceTypes = offered.length ? offered : settings.serviceTypes;
  // Payment options: "online" only when the restaurant's Razorpay is ready (the server enforces the same)
  const offeredPayments = settings.paymentModes.filter((m) => m !== 'online' || settings.onlinePaymentReady);
  const paymentModes = offeredPayments.length ? offeredPayments : ['counter'];
  const [paymentMode, setPaymentMode] = useState('counter');

  // Saved delivery address (one per user), loaded once logged in
  const [address, setAddress] = useState(null);
  const [addressStatus, setAddressStatus] = useState('idle'); // idle | loading | ready | error
  const loadAddress = useCallback(async () => {
    setAddressStatus('loading');
    try {
      setAddress(await addressApi.get());
      setAddressStatus('ready');
    } catch (err) {
      console.error('Failed to load delivery address:', err);
      setAddressStatus('error');
    }
  }, []);
  useEffect(() => {
    if (token) loadAddress();
    else {
      setAddress(null);
      setAddressStatus('idle');
    }
  }, [token, loadAddress]);
  const saveAddress = async (draft) => {
    const saved = await addressApi.save(draft);
    setAddress(saved);
    setAddressStatus('ready');
    return saved;
  };
  useEffect(() => {
    if (!tenantId) return undefined;
    let active = true;
    tenantSettingsApi
      .getPublic(tenantId)
      .then((s) => active && setSettings(s))
      .catch((err) => console.error('Failed to load tenant settings, using defaults:', err))
      .finally(() => active && setSettingsLoaded(true));
    return () => {
      active = false;
    };
  }, [tenantId]);

  // Keep the selected service type valid for this tenant
  useEffect(() => {
    if (settingsLoaded && !serviceTypes.includes(cart.deliveryMode)) {
      dispatch({ type: CART_ACTIONS.SET_DELIVERY_MODE, payload: serviceTypes[0] });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settingsLoaded, serviceTypes.join(','), cart.deliveryMode]);

  // Keep the selected payment option valid for this tenant
  useEffect(() => {
    if (!paymentModes.includes(paymentMode)) setPaymentMode(paymentModes[0]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paymentModes.join(','), paymentMode]);

  const subtotal = cart.items.reduce((sum, item) => sum + item.subtotal, 0);
  const discount = 0; // Can be implemented later
  // Mirrors OrderService.PlaceOrderAsync; the server recomputes and stores the authoritative value.
  const tax = round2(Math.max(0, subtotal - discount) * settings.gstPercent / 100);
  const cgst = round2(tax / 2);
  const sgst = round2(tax - cgst);

  // Delivery: straight-line distance from the restaurant; flat fee, free at/above the threshold (mirrors OrderService)
  const isDelivery = cart.deliveryMode === 'delivery';
  const distanceKm = deliveryConfigured && address
    ? roundKm(haversineKm(settings.storeLatitude, settings.storeLongitude, Number(address.latitude), Number(address.longitude)))
    : null;
  const inRange = distanceKm != null && distanceKm <= settings.deliveryRadiusKm;
  const freeDelivery = settings.freeDeliveryAbove != null && subtotal >= settings.freeDeliveryAbove;
  const deliveryFee = isDelivery && inRange && !freeDelivery ? round2(settings.deliveryFee) : 0;
  const amountForFreeDelivery =
    settings.freeDeliveryAbove != null && !freeDelivery ? round2(settings.freeDeliveryAbove - subtotal) : 0;
  // Delivery orders need a saved address inside the range
  const deliveryBlocked = isDelivery && (!address || !inRange);

  const finalAmount = round2(subtotal + tax + deliveryFee - discount);
  const itemCount = cart.items.reduce((sum, item) => sum + item.quantity, 0);

  // Cart actions (stable: they only use dispatch, so memoized components don't re-render)
  const addItem = useCallback((item, quantity = 1) => {
    dispatch({ type: CART_ACTIONS.ADD_ITEM, payload: { item, quantity } });
  }, []);

  const updateQuantity = useCallback((itemIndex, quantity) => {
    dispatch({ type: CART_ACTIONS.UPDATE_QUANTITY, payload: { itemIndex, quantity } });
  }, []);

  const removeItem = useCallback((itemIndex) => {
    dispatch({ type: CART_ACTIONS.REMOVE_ITEM, payload: { itemIndex } });
  }, []);

  /** Set a menu item's quantity by its id (0 removes it). */
  const setFoodQuantity = useCallback((item, quantity) => {
    dispatch({ type: CART_ACTIONS.SET_FOOD_QUANTITY, payload: { item, quantity } });
  }, []);

  const clearCart = useCallback(() => {
    dispatch({ type: CART_ACTIONS.CLEAR_CART });
  }, []);

  const setTableId = useCallback((tableId) => {
    dispatch({ type: CART_ACTIONS.SET_TABLE_ID, payload: tableId });
  }, []);

  const setDeliveryMode = useCallback((mode) => {
    dispatch({ type: CART_ACTIONS.SET_DELIVERY_MODE, payload: mode });
  }, []);

  const setNotes = useCallback((notes) => {
    dispatch({ type: CART_ACTIONS.SET_NOTES, payload: notes });
  }, []);

  // Get order data for API
  const getOrderData = () => {
    return {
      tableId: cart.tableId,
      deliveryMode: cart.deliveryMode,
      paymentMode,
      notes: cart.notes,
      items: cart.items.map(item => ({
        foodItemId: item.foodItemId,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
      })),
      discount,
      tax,
    };
  };

  const value = {
    cart,
    subtotal,
    tax,
    cgst,
    sgst,
    gstPercent: settings.gstPercent,
    gstin: settings.gstin,
    serviceTypes,
    paymentModes,
    paymentMode,
    setPaymentMode,
    settings,
    // Delivery
    address,
    addressStatus,
    loadAddress,
    saveAddress,
    distanceKm,
    inRange,
    deliveryFee,
    freeDelivery,
    amountForFreeDelivery,
    deliveryBlocked,
    discount,
    finalAmount,
    itemCount,
    addItem,
    updateQuantity,
    removeItem,
    setFoodQuantity,
    clearCart,
    setTableId,
    setDeliveryMode,
    setNotes,
    getOrderData,
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
};

export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
};