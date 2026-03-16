import { useState, useEffect, useCallback } from "react";
import { productsAPI } from "../lib/api";
import { ReviewSidebar } from "../components/ReviewSidebar";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Badge } from "../components/ui/badge";
import { toast } from "sonner";
import { ShoppingCart, Search, Package, Loader2 } from "lucide-react";

const SIZES = ["XS", "S", "M", "L", "XL", "2XL", "3XL"];

export default function ClientStorefront() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [orderMatrix, setOrderMatrix] = useState({});
  const [reviewOpen, setReviewOpen] = useState(false);

  const loadProducts = useCallback(async () => {
    try {
      const res = await productsAPI.getAll();
      setProducts(res.data);
    } catch (err) {
      toast.error("Failed to load products");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  const updateQuantity = (productId, size, value) => {
    const qty = value === "" ? "" : Math.max(0, parseInt(value) || 0);
    setOrderMatrix((prev) => ({
      ...prev,
      [productId]: {
        ...prev[productId],
        [size]: qty,
      },
    }));
  };

  const getTotalUnits = () => {
    let total = 0;
    Object.values(orderMatrix).forEach((sizes) => {
      Object.values(sizes).forEach((qty) => {
        total += parseInt(qty) || 0;
      });
    });
    return total;
  };

  const getProductTotal = (productId) => {
    if (!orderMatrix[productId]) return 0;
    return Object.values(orderMatrix[productId]).reduce(
      (sum, qty) => sum + (parseInt(qty) || 0),
      0
    );
  };

  const clearOrder = () => {
    setOrderMatrix({});
  };

  const filtered = products.filter((p) =>
    p.title.toLowerCase().includes(search.toLowerCase())
  );

  const totalUnits = getTotalUnits();

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <Loader2 className="w-6 h-6 animate-spin text-zinc-500" />
      </div>
    );
  }

  return (
    <div className="min-h-screen" data-testid="client-storefront">
      {/* Header */}
      <div className="sticky top-0 lg:top-0 z-20 bg-[#09090b]/95 backdrop-blur-lg border-b border-zinc-800/60">
        <div className="px-6 lg:px-8 py-5 flex items-center justify-between gap-4">
          <div className="flex-1">
            <h3 className="text-xs font-bold tracking-widest uppercase text-zinc-500">
              Matrix Storefront
            </h3>
            <h1 className="text-2xl lg:text-3xl font-bold tracking-tight uppercase text-white mt-1">
              Order Products
            </h1>
          </div>

          {/* Search */}
          <div className="relative hidden sm:block w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-600" />
            <Input
              data-testid="product-search-input"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search products..."
              className="pl-10 bg-zinc-950 border-zinc-800 focus:ring-1 focus:ring-white focus:border-white rounded-sm h-10 text-white text-sm"
            />
          </div>

          {/* Cart Button */}
          <Button
            data-testid="open-review-sidebar"
            onClick={() => setReviewOpen(true)}
            className={`relative rounded-sm font-bold uppercase tracking-wider text-xs h-10 ${
              totalUnits > 0
                ? "bg-red-600 text-white hover:bg-red-700 pulse-glow"
                : "bg-zinc-900 text-zinc-400 hover:bg-zinc-800 hover:text-white border border-zinc-800"
            }`}
          >
            <ShoppingCart className="w-4 h-4 mr-2" strokeWidth={1.5} />
            Review Order
            {totalUnits > 0 && (
              <Badge
                className="ml-2 rounded-none bg-white text-black text-[10px] px-1.5 py-0"
                data-testid="cart-badge"
              >
                {totalUnits}
              </Badge>
            )}
          </Button>
        </div>

        {/* Mobile Search */}
        <div className="sm:hidden px-6 pb-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-600" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search..."
              className="pl-10 bg-zinc-950 border-zinc-800 rounded-sm h-9 text-white text-sm"
            />
          </div>
        </div>

        {/* Size Header Row - Desktop */}
        <div className="hidden lg:flex items-center px-8 py-2 border-t border-zinc-800/40 bg-zinc-900/30">
          <div className="w-20" />
          <div className="flex-1 min-w-0 px-4" />
          <div className="flex items-center gap-1">
            {SIZES.map((size) => (
              <div
                key={size}
                className="w-16 text-center text-[10px] font-bold tracking-widest uppercase text-zinc-600"
              >
                {size}
              </div>
            ))}
            <div className="w-16 text-center text-[10px] font-bold tracking-widest uppercase text-red-600">
              Total
            </div>
          </div>
        </div>
      </div>

      {/* Product Grid */}
      <div className="animate-stagger">
        {filtered.length === 0 ? (
          <div className="text-center py-20">
            <Package className="w-12 h-12 text-zinc-700 mx-auto mb-4" strokeWidth={1.5} />
            <p className="text-zinc-500 uppercase tracking-wider text-sm">No products found</p>
          </div>
        ) : (
          filtered.map((product) => {
            const productTotal = getProductTotal(product.id);
            return (
              <div
                key={product.id}
                className="product-row border-b border-zinc-800/40 px-6 lg:px-8 py-4 lg:py-3"
                data-testid={`product-row-${product.id}`}
              >
                {/* Desktop Layout */}
                <div className="hidden lg:flex items-center">
                  {/* Image */}
                  <div className="w-20 h-16 rounded-sm overflow-hidden bg-zinc-900 flex-shrink-0">
                    <img
                      src={product.image}
                      alt={product.title}
                      className="w-full h-full object-cover"
                      loading="lazy"
                    />
                  </div>

                  {/* Title + Info */}
                  <div className="flex-1 min-w-0 px-4">
                    <p className="text-sm font-semibold text-white uppercase tracking-wide truncate">
                      {product.title}
                    </p>
                    <div className="flex items-center gap-3 mt-1">
                      <span className="text-xs font-mono text-zinc-500">
                        ${product.base_price.toFixed(2)}
                      </span>
                      <span className="text-[10px] font-mono text-zinc-700">
                        {product.gary_id}
                      </span>
                      <span className="text-[10px] font-mono text-zinc-700">
                        BIN: {product.bin_location}
                      </span>
                    </div>
                  </div>

                  {/* Size Inputs - Horizontal */}
                  <div className="flex items-center gap-1">
                    {SIZES.map((size) => (
                      <input
                        key={size}
                        type="number"
                        min="0"
                        data-testid={`size-input-${product.id}-${size}`}
                        value={orderMatrix[product.id]?.[size] ?? ""}
                        onChange={(e) =>
                          updateQuantity(product.id, size, e.target.value)
                        }
                        placeholder="0"
                        className="matrix-input w-16 h-10 rounded-sm"
                      />
                    ))}
                    {/* Product Total */}
                    <div
                      className={`w-16 h-10 flex items-center justify-center font-mono text-sm font-bold rounded-sm ${
                        productTotal > 0
                          ? "bg-red-600/10 text-red-500 border border-red-600/30"
                          : "text-zinc-700"
                      }`}
                      data-testid={`product-total-${product.id}`}
                    >
                      {productTotal || "—"}
                    </div>
                  </div>
                </div>

                {/* Mobile Layout */}
                <div className="lg:hidden">
                  <div className="flex items-start gap-3 mb-3">
                    <div className="w-16 h-16 rounded-sm overflow-hidden bg-zinc-900 flex-shrink-0">
                      <img
                        src={product.image}
                        alt={product.title}
                        className="w-full h-full object-cover"
                        loading="lazy"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-white uppercase tracking-wide">
                        {product.title}
                      </p>
                      <p className="text-xs font-mono text-zinc-500 mt-0.5">
                        ${product.base_price.toFixed(2)} | {product.gary_id}
                      </p>
                    </div>
                    {productTotal > 0 && (
                      <Badge className="rounded-none bg-red-600/10 text-red-500 border-red-600/30 text-[10px] font-mono">
                        {productTotal}
                      </Badge>
                    )}
                  </div>
                  {/* Size Inputs - Vertical Stack */}
                  <div className="grid grid-cols-4 gap-2">
                    {SIZES.map((size) => (
                      <div key={size} className="flex flex-col items-center gap-1">
                        <span className="text-[10px] font-bold tracking-widest uppercase text-zinc-600">
                          {size}
                        </span>
                        <input
                          type="number"
                          min="0"
                          value={orderMatrix[product.id]?.[size] ?? ""}
                          onChange={(e) =>
                            updateQuantity(product.id, size, e.target.value)
                          }
                          placeholder="0"
                          className="matrix-input w-full h-10 rounded-sm"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Review Sidebar */}
      {reviewOpen && (
        <>
          <div
            className="fixed inset-0 bg-black/80 backdrop-blur-sm z-[9998]"
            onClick={() => setReviewOpen(false)}
          />
          <ReviewSidebar
            orderMatrix={orderMatrix}
            products={products}
            onClose={() => setReviewOpen(false)}
            onClear={clearOrder}
            onOrderPlaced={loadProducts}
          />
        </>
      )}
    </div>
  );
}
