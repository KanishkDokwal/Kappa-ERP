import { useState } from "react";
import { ordersAPI } from "../lib/api";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { ScrollArea } from "./ui/scroll-area";
import { Separator } from "./ui/separator";
import { toast } from "sonner";
import { X, ShoppingCart, Loader2, FileCheck, Trash2 } from "lucide-react";

const SIZES = ["XS", "S", "M", "L", "XL", "2XL", "3XL"];

export const ReviewSidebar = ({ orderMatrix, products, onClose, onClear, onOrderPlaced }) => {
  const [poNumber, setPoNumber] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Build items from matrix
  const items = [];
  let grandTotal = 0;

  Object.entries(orderMatrix).forEach(([productId, sizes]) => {
    const product = products.find((p) => p.id === productId);
    if (!product) return;
    const totalForProduct = Object.values(sizes).reduce((sum, qty) => sum + (parseInt(qty) || 0), 0);
    if (totalForProduct === 0) return;

    grandTotal += totalForProduct;
    items.push({
      product_id: productId,
      product_title: product.title,
      gary_id: product.gary_id || "",
      bin_location: product.bin_location || "",
      sizes: Object.fromEntries(
        Object.entries(sizes)
          .filter(([, qty]) => parseInt(qty) > 0)
          .map(([s, q]) => [s, parseInt(q)])
      ),
      totalUnits: totalForProduct,
      basePrice: product.base_price,
    });
  });

  const totalValue = items.reduce(
    (sum, item) => sum + item.totalUnits * item.basePrice,
    0
  );

  const handleSubmit = async () => {
    if (!poNumber.trim()) {
      toast.error("Please enter a PO Number");
      return;
    }
    if (items.length === 0) {
      toast.error("No items in order");
      return;
    }
    setSubmitting(true);
    try {
      const orderItems = items.map(({ product_id, product_title, gary_id, bin_location, sizes }) => ({
        product_id,
        product_title,
        gary_id,
        bin_location,
        sizes,
      }));
      await ordersAPI.create({ po_number: poNumber.trim(), items: orderItems });
      toast.success("Order placed successfully!");
      onOrderPlaced?.();
      onClear?.();
      onClose?.();
    } catch (err) {
      toast.error(err.response?.data?.detail || "Failed to place order");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed right-0 top-0 h-full w-full sm:w-96 bg-[#09090b] border-l border-zinc-800/60 z-[9999] slide-in-right flex flex-col" data-testid="review-sidebar">
      {/* Header */}
      <div className="px-6 py-5 border-b border-zinc-800/60 flex items-center justify-between">
        <div>
          <h3 className="text-xs font-bold tracking-widest uppercase text-zinc-500">Review</h3>
          <h2 className="text-xl font-bold tracking-tight uppercase text-white mt-1">
            Your Order
          </h2>
        </div>
        <button
          data-testid="close-review-sidebar"
          onClick={onClose}
          className="text-zinc-500 hover:text-white transition-colors duration-200"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Items */}
      <ScrollArea className="flex-1 px-6 py-4">
        {items.length === 0 ? (
          <div className="text-center py-16">
            <ShoppingCart className="w-10 h-10 text-zinc-700 mx-auto mb-4" strokeWidth={1.5} />
            <p className="text-sm text-zinc-600 uppercase tracking-wider">No items yet</p>
          </div>
        ) : (
          <div className="space-y-4">
            {items.map((item) => (
              <div
                key={item.product_id}
                className="border border-zinc-800/60 rounded-sm p-4"
                data-testid={`review-item-${item.product_id}`}
              >
                <p className="text-sm font-semibold text-white mb-2 uppercase tracking-wide">
                  {item.product_title}
                </p>
                <div className="flex flex-wrap gap-2 mb-2">
                  {SIZES.map((size) => {
                    const qty = item.sizes[size];
                    if (!qty) return null;
                    return (
                      <span
                        key={size}
                        className="text-[10px] font-mono font-bold bg-zinc-900 border border-zinc-800 px-2 py-1 text-zinc-300 rounded-sm"
                      >
                        {size}: {qty}
                      </span>
                    );
                  })}
                </div>
                <div className="flex justify-between text-xs text-zinc-500">
                  <span className="font-mono">{item.totalUnits} units</span>
                  <span className="font-mono">${(item.totalUnits * item.basePrice).toFixed(2)}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </ScrollArea>

      {/* Footer */}
      <div className="border-t border-zinc-800/60 px-6 py-5 space-y-4">
        {/* Totals */}
        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <span className="text-zinc-500 uppercase tracking-wider text-xs font-bold">Total Units</span>
            <span className="font-mono text-white font-bold" data-testid="review-total-units">{grandTotal}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-zinc-500 uppercase tracking-wider text-xs font-bold">Est. Value</span>
            <span className="font-mono text-white font-bold" data-testid="review-total-value">${totalValue.toFixed(2)}</span>
          </div>
        </div>

        <Separator className="bg-zinc-800" />

        {/* PO Number */}
        <div>
          <Label className="text-xs font-bold tracking-widest uppercase text-zinc-500">
            PO Number
          </Label>
          <Input
            data-testid="po-number-input"
            value={poNumber}
            onChange={(e) => setPoNumber(e.target.value)}
            placeholder="Enter PO Number"
            className="mt-2 bg-zinc-950 border-zinc-800 focus:ring-1 focus:ring-white focus:border-white rounded-sm h-10 text-white font-mono"
          />
        </div>

        {/* Actions */}
        <div className="flex gap-2">
          <Button
            data-testid="clear-order-button"
            onClick={onClear}
            variant="outline"
            className="border-zinc-700 text-zinc-400 hover:bg-zinc-900 hover:text-white rounded-sm uppercase tracking-wider text-xs flex-1"
          >
            <Trash2 className="w-3 h-3 mr-1" />
            Clear
          </Button>
          <Button
            data-testid="submit-order-button"
            onClick={handleSubmit}
            disabled={submitting || items.length === 0}
            className="bg-red-600 text-white hover:bg-red-700 rounded-sm font-bold uppercase tracking-wider text-xs flex-[2]"
          >
            {submitting ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <>
                <FileCheck className="w-4 h-4 mr-1" />
                Place Order
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  );
};
