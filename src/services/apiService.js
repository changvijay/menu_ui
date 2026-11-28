// API configuration and service functions
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;
// const API_BASE_URL = 'http://localhost:8080/api';
// API endpoints
export const API_ENDPOINTS = {
  FOOD_ITEMS: `${API_BASE_URL}/menu/food_items`,
  CATEGORIES: `${API_BASE_URL}/menu/categories`,
  RATINGS: `${API_BASE_URL}/menu/ratings`,
  ORDERS: `${API_BASE_URL}/order`,
  WEBSOCKET: `${window.location.protocol === 'https:' ? 'wss:' : 'ws:'}//${import.meta.env.VITE_WEBSOCKET_URL}`,
  // Operations endpoints
  CASH_FLOW_CATEGORIES: `${API_BASE_URL}/operations/cash-flow-categories`,
  CASH_FLOW: `${API_BASE_URL}/operations/cash-flow`,
  CAFE_TABLES: `${API_BASE_URL}/operations/cafe-tables`,
  INVENTORY: `${API_BASE_URL}/operations/inventory`,
  INVENTORY_TRANSACTIONS: `${API_BASE_URL}/operations/inventory/transactions`,
  // Auth endpoints
  USERS: `${API_BASE_URL}/auth/getusers`,
  UPDATE_ROLE: `${API_BASE_URL}/auth/UpdateRole`,
  GET_TENANT_ID: `${API_BASE_URL}/auth/GetTenantId`,
  UPDATE_TENANT_ID: `${API_BASE_URL}/auth/UpdateTenantId`,
  PROFILE: `${API_BASE_URL}/auth/profile`,
  // Business analytics
  BUSINESS_DASHBOARD: `${API_BASE_URL}/operations/business-dashboard`,
  PROMOTIONS: `${API_BASE_URL}/operations/send-promotions`,
  // Tenant settings (GST, GSTIN, allowed service types)
  TENANT_SETTINGS: `${API_BASE_URL}/operations/settings`,
  TENANT_SETTINGS_PUBLIC: `${API_BASE_URL}/operations/settings/public`,
  // Razorpay (each tenant uses its own Razorpay account)
  PAYMENT_GATEWAY: `${API_BASE_URL}/payments/gateway`,
  RAZORPAY_ORDER: `${API_BASE_URL}/payments/razorpay/order`,
  RAZORPAY_VERIFY: `${API_BASE_URL}/payments/razorpay/verify`,
  // Add more endpoints here as needed
};

// Store logout callback to avoid circular dependencies
let authLogoutCallback = null;

// Set the logout callback from AuthContext
export const setAuthLogoutCallback = (logoutFn) => {
  authLogoutCallback = logoutFn;
};

// Generic API call function with authentication
const apiCall = async (url, options = {}) => {
  const token = localStorage.getItem('token');
  
  if (!token) {
    throw new Error('No authentication token found. Please log in.');
  }

  const config = {
    ...options,
    headers: {
      'Accept': 'application/json',
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
      ...options.headers,
    },
  };

  const response = await fetch(url, config);

  // Handle authentication errors - token expired or invalid
  if (response.status === 401 || response.status === 403) {
    console.log('Authentication failed - token may be expired');
    
    // Clear local storage immediately
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    
    // Call logout callback if available
    if (authLogoutCallback) {
      authLogoutCallback();
    }
    
    const errorText = await response.text();
    throw new Error(`Authentication failed: ${errorText || 'Please log in again.'}`);
  }

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`HTTP ${response.status}: ${errorText || response.statusText}`);
  }

  const data = await response.json();
  
  // Handle API response format: { success: boolean, message: string, data: any }
  if (data.success === false) {
    throw new Error(data.message || 'API request failed');
  }
  
  return data;
};

// Food Items API functions
export const foodItemsApi = {
  // Get all food items
  //console.log(API_ENDPOINTS.FOOD_ITEMS);
  getAll: async () => {
    try {
      console.log(API_ENDPOINTS.FOOD_ITEMS);
      const response = await apiCall(API_ENDPOINTS.FOOD_ITEMS, {
        method: 'GET',
      });
      
      // Return the data array from the API response
      return response.data || [];
    } catch (error) {
      console.error('Error fetching food items:', error);
      throw error;
    }
  },

  // Get food item by ID (if needed in future)
  getById: async (id) => {
    try {
      const response = await apiCall(`${API_ENDPOINTS.FOOD_ITEMS}/${id}`, {
        method: 'GET',
      });
      
      return response.data;
    } catch (error) {
      console.error(`Error fetching food item ${id}:`, error);
      throw error;
    }
  },

  // Submit rating for a food item
  submitRating: async (foodItemId, rating, review = '') => {
    return ratingsApi.submitRating({ foodItemId, rating, review });
  },

  // Get ratings and reviews for a food item
  getRatings: async (foodItemId) => {
    return ratingsApi.getByFoodItemId(foodItemId);
  },
};

// Categories API functions
export const categoriesApi = {
  // Get all categories
  getAll: async () => {
    try {
      const response = await apiCall(API_ENDPOINTS.CATEGORIES, {
        method: 'GET',
      });
      
      // Return the data array from the API response
      return response.data || [];
    } catch (error) {
      console.error('Error fetching categories:', error);
      throw error;
    }
  },

  // Get category by ID (if needed in future)
  getById: async (id) => {
    try {
      const response = await apiCall(`${API_ENDPOINTS.CATEGORIES}/${id}`, {
        method: 'GET',
      });
      
      return response.data;
    } catch (error) {
      console.error(`Error fetching category ${id}:`, error);
      throw error;
    }
  },
};

// Ratings API functions
export const ratingsApi = {
  // Get ratings & reviews for a food item (GET /api/menu/ratings/:foodItemId)
  getByFoodItemId: async (foodItemId) => {
    try {
      const response = await apiCall(`${API_ENDPOINTS.RATINGS}/${foodItemId}`, {
        method: 'GET',
        headers: {
          'Accept': 'text/plain, application/json',
        },
      });
      return response.data;
    } catch (error) {
      console.error(`Error fetching ratings for food item ${foodItemId}:`, error);
      throw error;
    }
  },

  // Submit rating for a food item (POST /api/menu/ratings)
  // Payload: { foodItemId: number, rating: number, review: string }
  submitRating: async ({ foodItemId, rating, review = '' }) => {
    try {
      const response = await apiCall(API_ENDPOINTS.RATINGS, {
        method: 'POST',
        headers: {
          'Accept': 'text/plain, application/json',
        },
        body: JSON.stringify({
          foodItemId,
          rating,
          review,
        }),
      });
      return response;
    } catch (error) {
      console.error('Error submitting rating:', error);
      throw error;
    }
  },

  // Alias for submitRating
  addRating: async (data) => ratingsApi.submitRating(data),
};

// Transform nested order response { order, user, items } into a flat structure
const transformOrderResponse = (entry) => {
  if (!entry.order) return entry; // already flat, return as-is
  return {
    ...entry.order,
    user: entry.user || null,
    items: (entry.items || []).map(item => ({
      ...item,
      foodItemName: item.name, // map 'name' to 'foodItemName' for UI compatibility
    })),
  };
};

// Order Management API functions
export const ordersApi = {
  // Place a new order (available to all authenticated users)
  placeOrder: async (orderData) => {
    try {
      const response = await apiCall(API_ENDPOINTS.ORDERS, {
        method: 'POST',
        body: JSON.stringify(orderData),
      });
      
      return response.data;
    } catch (error) {
      console.error('Error placing order:', error);
      throw error;
    }
  },

  // Get user orders (available to all authenticated users)
  getUserOrders: async (userId = null) => {
    try {
      const url = userId ? `${API_ENDPOINTS.ORDERS}?userId=${userId}` : API_ENDPOINTS.ORDERS;
      const response = await apiCall(url, {
        method: 'GET',
      });
      
      return (response.data || []).map(transformOrderResponse);
    } catch (error) {
      console.error('Error fetching user orders:', error);
      throw error;
    }
  },

  // Get pending orders (available to all authenticated users)
  getPendingOrders: async () => {
    try {
      const response = await apiCall(`${API_ENDPOINTS.ORDERS}/pending`, {
        method: 'GET',
      });
      
      return (response.data || []).map(transformOrderResponse);
    } catch (error) {
      console.error('Error fetching pending orders:', error);
      throw error;
    }
  },

  // Get order by ID (available to all authenticated users)
  getOrderById: async (orderId) => {
    try {
      const response = await apiCall(`${API_ENDPOINTS.ORDERS}/${orderId}`, {
        method: 'GET',
      });
      
      return transformOrderResponse(response.data);
    } catch (error) {
      console.error(`Error fetching order ${orderId}:`, error);
      throw error;
    }
  },

  // Get order by number (available to all authenticated users)
  getOrderByNumber: async (orderNumber) => {
    try {
      const response = await apiCall(`${API_ENDPOINTS.ORDERS}/number/${orderNumber}`, {
        method: 'GET',
      });
      
      return response.data;
    } catch (error) {
      console.error(`Error fetching order ${orderNumber}:`, error);
      throw error;
    }
  },

  // STAFF/ADMIN: Get all orders (requires staff or admin role)
  getAllOrders: async () => {
    if (!isStaffOrAdmin()) {
      throw new Error('Access denied. Staff or admin privileges required.');
    }

    try {
      const response = await apiCall(`${API_ENDPOINTS.ORDERS}/all`, {
        method: 'GET',
      });
      
      return (response.data || []).map(transformOrderResponse);
    } catch (error) {
      console.error('Error fetching all orders:', error);
      throw error;
    }
  },

  // STAFF/ADMIN: Update order status (requires staff or admin role)
  updateOrderStatus: async (orderId, newStatus) => {
    if (!isStaffOrAdmin()) {
      throw new Error('Access denied. Staff or admin privileges required.');
    }

    try {
      const response = await apiCall(`${API_ENDPOINTS.ORDERS}/${orderId}/status`, {
        method: 'PATCH',
        body: JSON.stringify(newStatus),
      });
      
      return response;
    } catch (error) {
      console.error(`Error updating order ${orderId} status:`, error);
      throw error;
    }
  },

  // CASHIER/ADMIN: Update order payment status
  updatePaymentStatus: async (orderId, paymentStatus) => {
    const role = (getUserRole() || '').toLowerCase();
    if (!['admin', 'cashier'].includes(role)) {
      throw new Error('Access denied. Cashier or admin privileges required.');
    }

    try {
      const response = await apiCall(`${API_ENDPOINTS.ORDERS}/${orderId}/payment_status`, {
        method: 'PATCH',
        body: JSON.stringify(paymentStatus),
      });
      
      return response;
    } catch (error) {
      console.error(`Error updating order ${orderId} payment status:`, error);
      throw error;
    }
  },

  // COOK/ADMIN: Update average wait time
  updateAvgWaitTime: async (orderId, avgWaitTime) => {
    const role = (getUserRole() || '').toLowerCase();
    if (!['admin', 'cook'].includes(role)) {
      throw new Error('Access denied. Cook or admin privileges required.');
    }

    try {
      const response = await apiCall(`${API_ENDPOINTS.ORDERS}/${orderId}/avg_wait_time`, {
        method: 'PATCH',
        body: JSON.stringify(avgWaitTime),
      });
      
      return response;
    } catch (error) {
      console.error(`Error updating order ${orderId} wait time:`, error);
      throw error;
    }
  },
};

// WebSocket Order Updates Client
export class OrderWebSocketClient {
  constructor(tableId = null) {
    this.tableId = tableId;
    this.ws = null;
    this.reconnectAttempts = 0;
    this.maxReconnectAttempts = 5;
    this.eventHandlers = {
      open: [],
      message: [],
      close: [],
      error: [],
    };
  }

  connect() {
    const token = localStorage.getItem('token');
    if (!token) {
      throw new Error('No authentication token found. Please log in.');
    }

    const wsUrl = `${API_ENDPOINTS.WEBSOCKET}?access_token=${token}${
      this.tableId ? `&tableId=${this.tableId}` : ''
    }`;
    
    this.ws = new WebSocket(wsUrl);

    this.ws.onopen = () => {
      console.log('WebSocket connected');
      this.reconnectAttempts = 0;
      this.eventHandlers.open.forEach(handler => handler());
      
      // Subscribe to order updates
      this.subscribe('orders');
    };

    this.ws.onmessage = (event) => {
      const message = JSON.parse(event.data);
      this.eventHandlers.message.forEach(handler => handler(message));
    };

    this.ws.onclose = () => {
      console.log('WebSocket disconnected');
      this.eventHandlers.close.forEach(handler => handler());
      this.handleReconnection();
    };

    this.ws.onerror = (error) => {
      console.error('WebSocket error:', error);
      this.eventHandlers.error.forEach(handler => handler(error));
    };
  }

  subscribe(channel, parameters = {}) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({
        action: 'subscribe',
        channel: channel,
        parameters: parameters,
      }));
    }
  }

  unsubscribe(channel) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({
        action: 'unsubscribe',
        channel: channel,
        parameters: {},
      }));
    }
  }

  addEventListener(event, handler) {
    if (this.eventHandlers[event]) {
      this.eventHandlers[event].push(handler);
    }
  }

  removeEventListener(event, handler) {
    if (this.eventHandlers[event]) {
      this.eventHandlers[event] = this.eventHandlers[event].filter(h => h !== handler);
    }
  }

  handleReconnection() {
    if (this.reconnectAttempts < this.maxReconnectAttempts) {
      setTimeout(() => {
        this.reconnectAttempts++;
        console.log(`Reconnecting... Attempt ${this.reconnectAttempts}`);
        this.connect();
      }, Math.pow(2, this.reconnectAttempts) * 1000); // Exponential backoff
    }
  }

  disconnect() {
    if (this.ws) {
      this.ws.close();
    }
  }
}

// Transform API data to component-friendly format
export const transformFoodItem = (apiItem) => {
  return {
    id: apiItem.id,
    name: apiItem.name || 'Unnamed Item',
    description: apiItem.description || 'No description available',
    price: apiItem.price,
    image: apiItem.imageUrl,
    isVegan: apiItem.isVegan || false,
    isGlutenFree: apiItem.isGlutenFree || false,
    spiceLevel: apiItem.spiceLevel || 0,
    preparationTime: apiItem.preparationTimeMin,
    calories: apiItem.calories,
    isAvailable: apiItem.available !== false, // Default to true if not specified
    categories: (apiItem.categories || []).map(cat => cat.name),
    ingredients: (apiItem.ingredients || []).map(ing => ing.name),
    allergens: (apiItem.allergens || []).map(all => all.name),
    averageRating: apiItem.avg_rating || 0,
    // Additional API fields that might be useful
    tenantId: apiItem.tenantId,
    categoryId: apiItem.categoryId,
    displayOrder: apiItem.displayOrder,
    createdAt: apiItem.createdAt,
    updatedAt: apiItem.updatedAt,
  };
};

// Transform category API data to component-friendly format
export const transformCategory = (apiCategory) => {
  return {
    id: apiCategory.id,
    name: apiCategory.name || 'Unnamed Category',
    slug: apiCategory.slug || '',
    imageUrl: apiCategory.imageUrl || '',
    displayOrder: apiCategory.displayOrder || 0,
    isActive: apiCategory.isActive !== false, // Default to true if not specified
    createdAt: apiCategory.createdAt,
  };
};

// Helper function to check if user is authenticated
export const isAuthenticated = () => {
  const token = localStorage.getItem('token');
  return !!token;
};

/**
 * Direct credentials login — calls POST /auth/login
 * Accepts { email, password } and returns the bearer token string on success.
 * Stores the token (and user, if returned) in localStorage.
 */
export const guestLogin = async ({ email, password }) => {
  const response = await fetch('/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });

  let data;
  try {
    data = await response.json();
  } catch {
    throw new Error('Unexpected response from authentication server.');
  }

  if (!response.ok) {
    throw new Error(data?.message || data?.error || `Login failed (${response.status}).`);
  }

  const token =
    data.token ||
    data.accessToken ||
    data.access_token ||
    data.data?.token ||
    data.data?.accessToken;

  if (!token) {
    throw new Error('Authentication succeeded but no token was returned.');
  }

  localStorage.setItem('token', token);
  const user = data.user || data.data?.user;
  if (user) localStorage.setItem('user', JSON.stringify(user));

  return token;
};

/**
 * Fetch tenant ID for the current domain
 * Calls POST /auth/GetTenantId
 */
export const getTenantId = async (domain = null) => {
  try {
    const domainName = domain || (window.location.origin.endsWith('/')
      ? window.location.origin
      : `${window.location.origin}/`);

    const response = await fetch(API_ENDPOINTS.GET_TENANT_ID, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify({ domainName }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`HTTP ${response.status}: ${errorText || response.statusText}`);
    }

    const data = await response.json();
    return data.tenantId ?? data.id;
  } catch (error) {
    console.error('Error fetching tenant ID:', error);
    throw error;
  }
};

/**
 * Fetch restaurant details from /auth/GetTenantId (details field)
 * Converts the JS object literal string from API into a JavaScript object.
 */
export const getRestaurantData = async (domain = null, icons = {}) => {
  try {
    const domainName = domain || (window.location.origin.endsWith('/')
      ? window.location.origin
      : `${window.location.origin}/`);

    const response = await fetch(API_ENDPOINTS.GET_TENANT_ID, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify({ domainName }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`HTTP ${response.status}: ${errorText || response.statusText}`);
    }

    const data = await response.json();
    if (!data.details) return null;

    let detailsStr = data.details.trim();
    if (detailsStr.startsWith('"') && detailsStr.endsWith('"')) {
      try {
        detailsStr = JSON.parse(detailsStr);
      } catch (e) {
        // ignore if parse fails
      }
    }

    const { Leaf, ChefHat, Wallet, Users, Truck, Heart } = icons;
    let res = null;
    try {
      const sanitized = detailsStr.replace(/(\w)"(\w)/g, "$1'$2");
      const fn = new Function('Leaf', 'ChefHat', 'Wallet', 'Users', 'Truck', 'Heart', `return (${sanitized});`);
      res = fn(Leaf, ChefHat, Wallet, Users, Truck, Heart);
    } catch {
      res = JSON.parse(detailsStr);
    }

    if (res && res.about && Array.isArray(res.about.whyChooseUs)) {
      const defaultIcons = [Leaf, ChefHat, Wallet, Users, Truck, Heart];
      res.about.whyChooseUs = res.about.whyChooseUs.map((item, idx) => ({
        ...item,
        icon: (typeof item.icon === 'function' || (typeof item.icon === 'object' && item.icon && item.icon.$$typeof))
          ? item.icon
          : (typeof item.icon === 'string' && icons[item.icon]) || defaultIcons[idx % defaultIcons.length],
      }));
    }

    return res;
  } catch (error) {
    console.error('Error fetching/parsing restaurant details:', error);
    throw error;
  }
};

// Helper function to check if user has admin role
export const isAdmin = () => {
  try {
    const userJson = localStorage.getItem('user');
    const user = userJson ? JSON.parse(userJson) : null;
    return user && user.role === 'admin';
  } catch {
    return false;
  }
};

// Returns the current user's role string (as stored, e.g. 'admin', 'CASHIER', 'cashier', etc.)
export const getUserRole = () => {
  try {
    const userJson = localStorage.getItem('user');
    const user = userJson ? JSON.parse(userJson) : null;
    return user?.role || 'user';
  } catch {
    return 'user';
  }
};

// Returns true for any role that can view / manage all orders (all roles except 'user')
// Case-insensitive so it works regardless of how the backend stores the role
export const isStaffOrAdmin = () => {
  const role = (getUserRole() || '').toLowerCase();
  return ['admin', 'cashier', 'server', 'cook'].includes(role);
};

// Helper function to get current user info
export const getCurrentUser = () => {
  try {
    const userJson = localStorage.getItem('user');
    return userJson ? JSON.parse(userJson) : null;
  } catch {
    return null;
  }
};

/**
 * Generic multipart/form-data API call function
 * Used for file uploads and FormData requests
 */
const apiCallFormData = async (url, options = {}) => {
  const token = localStorage.getItem('token');
  
  if (!token) {
    throw new Error('No authentication token found. Please log in.');
  }

  const config = {
    ...options,
    headers: {
      'Authorization': `Bearer ${token}`,
      ...options.headers,
    },
  };

  // Don't set Content-Type for FormData - let browser set it with boundary
  if (config.headers['Content-Type'] === 'application/json') {
    delete config.headers['Content-Type'];
  }

  const response = await fetch(url, config);

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`HTTP ${response.status}: ${errorText || response.statusText}`);
  }

  const data = await response.json();
  
  // Handle API response format
  if (data.success === false) {
    throw new Error(data.message || 'API request failed');
  }
  
  return data;
};

// Admin Ingredients API functions
export const ingredientsApi = {
  getAll: async () => {
    try {
      const response = await apiCall(`${API_BASE_URL}/menu/ingredients`, {
        method: 'GET',
      });
      return response.data || [];
    } catch (error) {
      console.error('Error fetching ingredients:', error);
      throw error;
    }
  },

  create: async (name) => {
    try {
      const response = await apiCall(`${API_BASE_URL}/menu/ingredients`, {
        method: 'POST',
        body: JSON.stringify(name),
      });
      return response.data;
    } catch (error) {
      console.error('Error creating ingredient:', error);
      throw error;
    }
  },

  delete: async (id) => {
    try {
      const response = await apiCall(`${API_BASE_URL}/menu/ingredients/${id}`, {
        method: 'DELETE',
      });
      return response;
    } catch (error) {
      console.error(`Error deleting ingredient ${id}:`, error);
      throw error;
    }
  },
};

// Admin Allergens API functions
export const allergensApi = {
  getAll: async () => {
    try {
      const response = await apiCall(`${API_BASE_URL}/menu/allergens`, {
        method: 'GET',
      });
      return response.data || [];
    } catch (error) {
      console.error('Error fetching allergens:', error);
      throw error;
    }
  },

  create: async (name) => {
    try {
      const response = await apiCall(`${API_BASE_URL}/menu/allergens`, {
        method: 'POST',
        body: JSON.stringify(name),
      });
      return response.data;
    } catch (error) {
      console.error('Error creating allergen:', error);
      throw error;
    }
  },

  delete: async (id) => {
    try {
      const response = await apiCall(`${API_BASE_URL}/menu/allergens/${id}`, {
        method: 'DELETE',
      });
      return response;
    } catch (error) {
      console.error(`Error deleting allergen ${id}:`, error);
      throw error;
    }
  },
};

// Admin Categories API functions (extend existing)
export const adminCategoriesApi = {
  getAll: categoriesApi.getAll,

  create: async (formData) => {
    try {
      const response = await apiCallFormData(`${API_BASE_URL}/menu/categories`, {
        method: 'POST',
        body: formData,
      });
      return response.data;
    } catch (error) {
      console.error('Error creating category:', error);
      throw error;
    }
  },

  delete: async (id) => {
    try {
      const response = await apiCall(`${API_BASE_URL}/menu/categories/${id}`, {
        method: 'DELETE',
      });
      return response;
    } catch (error) {
      console.error(`Error deleting category ${id}:`, error);
      throw error;
    }
  },
};

// Admin Food Items API functions (extend existing)
export const adminFoodItemsApi = {
  getAll: foodItemsApi.getAll,

  create: async (formData) => {
    try {
      const response = await apiCallFormData(`${API_BASE_URL}/menu/food_items`, {
        method: 'POST',
        body: formData,
      });
      return response.data;
    } catch (error) {
      console.error('Error creating food item:', error);
      throw error;
    }
  },

  update: async (formData) => {
    try {
      const response = await apiCallFormData(`${API_BASE_URL}/menu/food_items`, {
        method: 'PATCH',
        body: formData,
      });
      return response.data;
    } catch (error) {
      console.error('Error updating food item:', error);
      throw error;
    }
  },

  updateImage: async (id, imageFile) => {
    try {
      const formData = new FormData();
      formData.append('newImage', imageFile);
      const response = await apiCallFormData(`${API_BASE_URL}/menu/updatefooditemimg/${id}`, {
        method: 'PATCH',
        body: formData,
      });
      return response;
    } catch (error) {
      console.error(`Error updating image for food item ${id}:`, error);
      throw error;
    }
  },

  delete: async (id) => {
    try {
      const response = await apiCall(`${API_BASE_URL}/menu/food_items/${id}`, {
        method: 'DELETE',
      });
      return response;
    } catch (error) {
      console.error(`Error deleting food item ${id}:`, error);
      throw error;
    }
  },
};

// Cash Flow Categories API functions
export const cashFlowCategoriesApi = {
  getAll: async () => {
    try {
      const response = await apiCall(API_ENDPOINTS.CASH_FLOW_CATEGORIES, {
        method: 'GET',
      });
      return response.data || [];
    } catch (error) {
      console.error('Error fetching cash flow categories:', error);
      const errorMessage = error.message?.includes('token') 
        ? 'Authentication failed. Please log in again.'
        : error.message?.includes('403') || error.message?.includes('401')
        ? 'Access denied. You do not have permission to view cash flow categories.'
        : error.message?.includes('500')
        ? 'Server error occurred while fetching cash flow categories. Please try again later.'
        : `Failed to fetch cash flow categories: ${error.message}`;
      throw new Error(errorMessage);
    }
  },

  create: async (categoryData) => {
    try {
      const response = await apiCall(API_ENDPOINTS.CASH_FLOW_CATEGORIES, {
        method: 'POST',
        body: JSON.stringify(categoryData),
      });
      return response.data;
    } catch (error) {
      console.error('Error creating cash flow category:', error);
      const errorMessage = error.message?.includes('token')
        ? 'Authentication failed. Please log in again.'
        : error.message?.includes('403') || error.message?.includes('401')
        ? 'Access denied. You do not have permission to create cash flow categories.'
        : error.message?.includes('400')
        ? 'Invalid category data provided. Please check your input and try again.'
        : error.message?.includes('409')
        ? 'A category with this name already exists.'
        : error.message?.includes('500')
        ? 'Server error occurred while creating cash flow category. Please try again later.'
        : `Failed to create cash flow category: ${error.message}`;
      throw new Error(errorMessage);
    }
  },
};

// Cash Flow API functions
export const cashFlowApi = {
  // Get cash flow categories
  getCategories: async () => {
    try {
      const response = await apiCall(API_ENDPOINTS.CASH_FLOW_CATEGORIES, {
        method: 'GET',
      });
      return response.data || [];
    } catch (error) {
      console.error('Error fetching cash flow categories:', error);
      const errorMessage = error.message?.includes('token')
        ? 'Authentication failed. Please log in again.'
        : error.message?.includes('403') || error.message?.includes('401')
        ? 'Access denied. You do not have permission to view cash flow categories.'
        : error.message?.includes('500')
        ? 'Server error occurred while fetching cash flow categories. Please try again later.'
        : `Failed to fetch cash flow categories: ${error.message}`;
      throw new Error(errorMessage);
    }
  },

  getAll: async (range = 2) => { // Default to range 2 (7 days)
    try {
      const url = `${API_ENDPOINTS.CASH_FLOW}?range=${range}`;
      const response = await apiCall(url, {
        method: 'GET',
      });
      return response.data || [];
    } catch (error) {
      console.error('Error fetching cash flow:', error);
      const errorMessage = error.message?.includes('token')
        ? 'Authentication failed. Please log in again.'
        : error.message?.includes('403') || error.message?.includes('401')
        ? 'Access denied. You do not have permission to view cash flow data.'
        : error.message?.includes('400')
        ? `Invalid range parameter: ${range}. Valid options are: 1 (today), 2 (7 days), 3 (30 days), 4 (365 days), 5 (all time).`
        : error.message?.includes('500')
        ? 'Server error occurred while fetching cash flow data. Please try again later.'
        : `Failed to fetch cash flow data: ${error.message}`;
      throw new Error(errorMessage);
    }
  },

  create: async (cashFlowData) => {
    try {
      const response = await apiCall(API_ENDPOINTS.CASH_FLOW, {
        method: 'POST',
        body: JSON.stringify(cashFlowData),
      });
      return response.data;
    } catch (error) {
      console.error('Error creating cash flow entry:', error);
      const errorMessage = error.message?.includes('token')
        ? 'Authentication failed. Please log in again.'
        : error.message?.includes('403') || error.message?.includes('401')
        ? 'Access denied. You do not have permission to create cash flow entries.'
        : error.message?.includes('400')
        ? 'Invalid cash flow data provided. Please check your input and try again.'
        : error.message?.includes('500')
        ? 'Server error occurred while creating cash flow entry. Please try again later.'
        : `Failed to create cash flow entry: ${error.message}`;
      throw new Error(errorMessage);
    }
  },

  delete: async (id) => {
    try {
      const response = await apiCall(`${API_ENDPOINTS.CASH_FLOW}/${id}`, {
        method: 'DELETE',
      });
      return response;
    } catch (error) {
      console.error(`Error deleting cash flow entry ${id}:`, error);
      const errorMessage = error.message?.includes('token')
        ? 'Authentication failed. Please log in again.'
        : error.message?.includes('403') || error.message?.includes('401')
        ? 'Access denied. You do not have permission to delete cash flow entries.'
        : error.message?.includes('404')
        ? 'Cash flow entry not found. It may have already been deleted.'
        : error.message?.includes('500')
        ? 'Server error occurred while deleting cash flow entry. Please try again later.'
        : `Failed to delete cash flow entry: ${error.message}`;
      throw new Error(errorMessage);
    }
  },
};

// Cafe Tables API functions
export const cafeTablesApi = {
  getAll: async () => {
    try {
      const response = await apiCall(API_ENDPOINTS.CAFE_TABLES, {
        method: 'GET',
      });
      return response.data || [];
    } catch (error) {
      console.error('Error fetching cafe tables:', error);
      const errorMessage = error.message?.includes('token')
        ? 'Authentication failed. Please log in again.'
        : error.message?.includes('403') || error.message?.includes('401')
        ? 'Access denied. You do not have permission to view cafe tables.'
        : error.message?.includes('500')
        ? 'Server error occurred while fetching cafe tables. Please try again later.'
        : `Failed to fetch cafe tables: ${error.message}`;
      throw new Error(errorMessage);
    }
  },

  create: async (tableData) => {
    try {
      const response = await apiCall(API_ENDPOINTS.CAFE_TABLES, {
        method: 'POST',
        body: JSON.stringify(tableData),
      });
      return response.data;
    } catch (error) {
      console.error('Error creating cafe table:', error);
      const errorMessage = error.message?.includes('token')
        ? 'Authentication failed. Please log in again.'
        : error.message?.includes('403') || error.message?.includes('401')
        ? 'Access denied. You do not have permission to create cafe tables.'
        : error.message?.includes('400')
        ? 'Invalid table data provided. Please check your input and try again.'
        : error.message?.includes('409')
        ? 'A table with this number already exists.'
        : error.message?.includes('500')
        ? 'Server error occurred while creating cafe table. Please try again later.'
        : `Failed to create cafe table: ${error.message}`;
      throw new Error(errorMessage);
    }
  },
};

// Inventory API functions
export const inventoryApi = {
  getAll: async () => {
    try {
      const response = await apiCall(API_ENDPOINTS.INVENTORY, {
        method: 'GET',
      });
      return response.data || [];
    } catch (error) {
      console.error('Error fetching inventory:', error);
      const errorMessage = error.message?.includes('token')
        ? 'Authentication failed. Please log in again.'
        : error.message?.includes('403') || error.message?.includes('401')
        ? 'Access denied. You do not have permission to view inventory.'
        : error.message?.includes('500')
        ? 'Server error occurred while fetching inventory. Please try again later.'
        : `Failed to fetch inventory: ${error.message}`;
      throw new Error(errorMessage);
    }
  },
};

// Users API functions
export const usersApi = {
  getAll: async () => {
    try {
      const response = await apiCall(API_ENDPOINTS.USERS, {
        method: 'GET',
      });
      return response.users || [];
    } catch (error) {
      console.error('Error fetching users:', error);
      const errorMessage = error.message?.includes('token')
        ? 'Authentication failed. Please log in again.'
        : error.message?.includes('403') || error.message?.includes('401')
        ? 'Access denied. You do not have permission to view users.'
        : error.message?.includes('500')
        ? 'Server error occurred while fetching users. Please try again later.'
        : `Failed to fetch users: ${error.message}`;
      throw new Error(errorMessage);
    }
  },
  updateRole: async (userId, role) => {
    try {
      const response = await apiCall(API_ENDPOINTS.UPDATE_ROLE, {
        method: 'POST',
        body: JSON.stringify({ id: userId, role: role }),
      });
      return response;
    } catch (error) {
      console.error('Error updating user role:', error);
      const errorMessage = error.message?.includes('token')
        ? 'Authentication failed. Please log in again.'
        : error.message?.includes('403') || error.message?.includes('401')
        ? 'Access denied. You do not have permission to update user roles.'
        : error.message?.includes('500')
        ? 'Server error occurred while updating user role. Please try again later.'
        : `Failed to update user role: ${error.message}`;
      throw new Error(errorMessage);
    }
  },
};

// Inventory Transactions API functions
export const inventoryTransactionsApi = {
  create: async (transactionData) => {
    try {
      const response = await apiCall(API_ENDPOINTS.INVENTORY_TRANSACTIONS, {
        method: 'POST',
        body: JSON.stringify(transactionData),
      });
      return response.data;
    } catch (error) {
      console.error('Error creating inventory transaction:', error);
      const errorMessage = error.message?.includes('token')
        ? 'Authentication failed. Please log in again.'
        : error.message?.includes('403') || error.message?.includes('401')
        ? 'Access denied. You do not have permission to create inventory transactions.'
        : error.message?.includes('400')
        ? 'Invalid transaction data provided. Please check your input and try again.'
        : error.message?.includes('409')
        ? 'Transaction conflict occurred. Please refresh and try again.'
        : error.message?.includes('500')
        ? 'Server error occurred while creating inventory transaction. Please try again later.'
        : `Failed to create inventory transaction: ${error.message}`;
      throw new Error(errorMessage);
    }
  },
};

// Business Dashboard API
export const businessDashboardApi = {
  get: async (range = '1m') => {
    try {
      const response = await apiCall(`${API_ENDPOINTS.BUSINESS_DASHBOARD}?range=${range}`, {
        method: 'GET',
        headers: { 'Accept': 'text/plain' },
      });
      return response.data;
    } catch (error) {
      console.error('Error fetching business dashboard:', error);
      throw error;
    }
  },
};

// Promotions API
export const promotionsApi = {
  send: async (formData) => {
    try {
      const response = await apiCallFormData(API_ENDPOINTS.PROMOTIONS, {
        method: 'POST',
        body: formData,
      });
      return response;
    } catch (error) {
      console.error('Error sending promotion:', error);
      throw error;
    }
  },
};

// Profile API
export const profileApi = {
  getProfile: async () => {
    try {
      const response = await apiCall(API_ENDPOINTS.PROFILE, {
        method: 'GET',
      });
      return response;
    } catch (error) {
      console.error('Error fetching user profile:', error);
      throw error;
    }
  },
};

// Tenant Details API
export const tenantApi = {
  getTenantDetails: async (domainName = null) => {
    try {
      const domain = domainName || (window.location.origin.endsWith('/') ? window.location.origin : `${window.location.origin}/`);
      const response = await fetch(API_ENDPOINTS.GET_TENANT_ID, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        body: JSON.stringify({ domainName: domain }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`HTTP ${response.status}: ${errorText || response.statusText}`);
      }

      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Error fetching tenant details:', error);
      throw error;
    }
  },

  updateTenantDetails: async (detailsData, domainName = null) => {
    try {
      const domain = domainName || (window.location.origin.endsWith('/') ? window.location.origin : `${window.location.origin}/`);
      const detailsStr = typeof detailsData === 'string' ? detailsData : JSON.stringify(detailsData);

      const response = await apiCall(API_ENDPOINTS.UPDATE_TENANT_ID, {
        method: 'PATCH',
        body: JSON.stringify({
          domainName: domain,
          details: detailsStr,
        }),
      });

      return response;
    } catch (error) {
      console.error('Error updating tenant details:', error);
      throw error;
    }
  },
};

// Tenant Settings API (public.tenant_settings)
export const SERVICE_TYPES = ['dinein', 'takeaway', 'delivery'];
// counter = pay at the counter; online = Razorpay (only when the tenant's gateway is ready)
export const PAYMENT_MODES = ['counter', 'online'];
export const DEFAULT_TENANT_SETTINGS = {
  gstPercent: 0,
  gstin: '',
  serviceTypes: SERVICE_TYPES,
  // Delivery (store location + radius must be set for delivery to work)
  storeLatitude: null,
  storeLongitude: null,
  deliveryRadiusKm: 0,
  deliveryFee: 0,
  freeDeliveryAbove: null, // null = never free
  paymentModes: ['counter'],
  onlinePaymentReady: false,
};

const numOrNull = (v) => (v === null || v === undefined || v === '' || !Number.isFinite(Number(v)) ? null : Number(v));

const normalizeTenantSettings = (data) => {
  const types = Array.isArray(data?.serviceTypes)
    ? SERVICE_TYPES.filter((t) => data.serviceTypes.includes(t))
    : [];
  const gst = Number(data?.gstPercent);
  return {
    gstPercent: Number.isFinite(gst) && gst >= 0 ? gst : 0,
    gstin: typeof data?.gstin === 'string' ? data.gstin : '',
    serviceTypes: types.length ? types : SERVICE_TYPES,
    storeLatitude: numOrNull(data?.storeLatitude),
    storeLongitude: numOrNull(data?.storeLongitude),
    deliveryRadiusKm: numOrNull(data?.deliveryRadiusKm) ?? 0,
    deliveryFee: numOrNull(data?.deliveryFee) ?? 0,
    freeDeliveryAbove: numOrNull(data?.freeDeliveryAbove),
    paymentModes: (() => {
      const modes = Array.isArray(data?.paymentModes)
        ? PAYMENT_MODES.filter((m) => data.paymentModes.includes(m))
        : [];
      return modes.length ? modes : ['counter'];
    })(),
    onlinePaymentReady: data?.onlinePaymentReady === true,
  };
};

/** Delivery can only be offered once the restaurant set its location and radius. */
export const isDeliveryConfigured = (s) =>
  s?.storeLatitude != null && s?.storeLongitude != null && Number(s?.deliveryRadiusKm) > 0;

export const tenantSettingsApi = {
  // No auth: checkout shows GST and service types before the customer logs in.
  getPublic: async (tenantId) => {
    const response = await fetch(`${API_ENDPOINTS.TENANT_SETTINGS_PUBLIC}/${tenantId}`, {
      headers: { Accept: 'application/json' },
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const res = await response.json();
    if (!res?.success) throw new Error(res?.message || 'Failed to load settings');
    return normalizeTenantSettings(res.data);
  },

  get: async () => {
    const res = await apiCall(API_ENDPOINTS.TENANT_SETTINGS, { method: 'GET' });
    if (!res?.success) throw new Error(res?.message || 'Failed to load settings');
    return normalizeTenantSettings(res.data);
  },

  update: async (settings) => {
    const res = await apiCall(API_ENDPOINTS.TENANT_SETTINGS, {
      method: 'PUT',
      body: JSON.stringify({
        gstPercent: Number(settings.gstPercent),
        gstin: (settings.gstin || '').trim().toUpperCase(),
        serviceTypes: settings.serviceTypes,
        storeLatitude: numOrNull(settings.storeLatitude),
        storeLongitude: numOrNull(settings.storeLongitude),
        deliveryRadiusKm: numOrNull(settings.deliveryRadiusKm) ?? 0,
        deliveryFee: numOrNull(settings.deliveryFee) ?? 0,
        freeDeliveryAbove: numOrNull(settings.freeDeliveryAbove),
        paymentModes: settings.paymentModes,
      }),
    });
    if (!res?.success) throw new Error(res?.message || 'Failed to save settings');
    return normalizeTenantSettings(res.data);
  },
};

/** apiCall throws "HTTP 400: {json}"; pull the server's message out of it. */
export const apiErrorMessage = (err, fallback = 'Something went wrong') => {
  const text = String(err?.message || '');
  const json = text.indexOf('{');
  if (json >= 0) {
    try {
      const body = JSON.parse(text.slice(json));
      if (body?.message) return body.message;
    } catch {
      // not JSON
    }
  }
  return text.replace(/^HTTP \d+:\s*/, '') || fallback;
};

// Razorpay payments (one Razorpay account per tenant)
export const paymentsApi = {
  /** Admin: { configured, enabled, keyId, hasSecret, hasWebhookSecret, mode, webhookUrl } (never secrets). */
  getGateway: async () => {
    const res = await apiCall(API_ENDPOINTS.PAYMENT_GATEWAY, { method: 'GET' });
    if (!res?.success) throw new Error(res?.message || 'Failed to load payment settings');
    return res.data;
  },
  /** Admin: blank keySecret/webhookSecret keep the saved ones. */
  saveGateway: async ({ enabled, keyId, keySecret, webhookSecret, clearWebhookSecret }) => {
    try {
      const res = await apiCall(API_ENDPOINTS.PAYMENT_GATEWAY, {
        method: 'PUT',
        body: JSON.stringify({
          enabled: !!enabled,
          keyId: (keyId || '').trim(),
          keySecret: (keySecret || '').trim() || null,
          webhookSecret: (webhookSecret || '').trim() || null,
          clearWebhookSecret: !!clearWebhookSecret,
        }),
      });
      if (!res?.success) throw new Error(res?.message || 'Failed to save payment settings');
      return res.data;
    } catch (err) {
      throw new Error(apiErrorMessage(err, 'Failed to save payment settings'));
    }
  },
  /** Customer: starts (or resumes) the Razorpay payment for an order awaiting payment. */
  createRazorpayOrder: async (orderId) => {
    try {
      const res = await apiCall(API_ENDPOINTS.RAZORPAY_ORDER, {
        method: 'POST',
        body: JSON.stringify({ orderId: Number(orderId) }),
      });
      if (!res?.success) throw new Error(res?.message || 'Could not start the payment');
      return res.data;
    } catch (err) {
      throw new Error(apiErrorMessage(err, 'Could not start the payment'));
    }
  },
  verifyRazorpay: async ({ razorpay_order_id, razorpay_payment_id, razorpay_signature }) => {
    try {
      const res = await apiCall(API_ENDPOINTS.RAZORPAY_VERIFY, {
        method: 'POST',
        body: JSON.stringify({
          razorpayOrderId: razorpay_order_id,
          razorpayPaymentId: razorpay_payment_id,
          razorpaySignature: razorpay_signature,
        }),
      });
      if (!res?.success) throw new Error(res?.message || 'Payment could not be verified');
      return res;
    } catch (err) {
      throw new Error(apiErrorMessage(err, 'Payment could not be verified'));
    }
  },
};

// Delivery address (one per user, public.user_addresses)
export const addressApi = {
  /** Returns the saved address or null. */
  get: async () => {
    const res = await apiCall(`${API_BASE_URL}/auth/address`, { method: 'GET' });
    return res?.data || null;
  },
  save: async (address) => {
    const res = await apiCall(`${API_BASE_URL}/auth/address`, {
      method: 'PUT',
      body: JSON.stringify({
        contactName: (address.contactName || '').trim(),
        phone: (address.phone || '').trim(),
        addressLine1: (address.addressLine1 || '').trim(),
        addressLine2: (address.addressLine2 || '').trim() || null,
        pincode: (address.pincode || '').trim() || null,
        latitude: Number(address.latitude),
        longitude: Number(address.longitude),
      }),
    });
    if (!res?.success) throw new Error(res?.message || 'Failed to save address');
    return res.data;
  },
};

export default {
  foodItemsApi,
  categoriesApi,
  ratingsApi,
  ordersApi,
  OrderWebSocketClient,
  transformFoodItem,
  transformCategory,
  isAuthenticated,
  isAdmin,
  getCurrentUser,
  setAuthLogoutCallback,
  // Admin APIs
  ingredientsApi,
  allergensApi,
  adminCategoriesApi,
  adminFoodItemsApi,
  // Operations APIs
  cashFlowCategoriesApi,
  cashFlowApi,
  cafeTablesApi,
  inventoryApi,
  inventoryTransactionsApi,
  businessDashboardApi,
  promotionsApi,
  profileApi,
  tenantApi,
  tenantSettingsApi,
  paymentsApi,
  addressApi,
};