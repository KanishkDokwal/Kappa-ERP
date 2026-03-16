import { useState, useEffect, useCallback } from "react";
import { productsAPI, schemaAPI } from "../lib/api";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "../components/ui/dialog";
import { toast } from "sonner";
import { Plus, Pencil, Trash2, Loader2, Package, Search } from "lucide-react";

export default function AdminProducts() {
  const [products, setProducts] = useState([]);
  const [schemaKeys, setSchemaKeys] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({
    title: "",
    image: "",
    base_price: 0,
    gary_id: "",
    bin_location: "",
    metadata: {},
  });
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [prodRes, schemaRes] = await Promise.all([
        productsAPI.getAll(),
        schemaAPI.getKeys(),
      ]);
      setProducts(prodRes.data);
      setSchemaKeys(schemaRes.data);
    } catch {
      toast.error("Failed to load data");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openCreate = () => {
    setEditing(null);
    const defaultMeta = {};
    schemaKeys.forEach((k) => (defaultMeta[k.key_name] = ""));
    setForm({
      title: "",
      image: "",
      base_price: 0,
      gary_id: "",
      bin_location: "",
      metadata: defaultMeta,
    });
    setDialogOpen(true);
  };

  const openEdit = (product) => {
    setEditing(product);
    const meta = { ...(product.metadata || {}) };
    schemaKeys.forEach((k) => {
      if (!(k.key_name in meta)) meta[k.key_name] = "";
    });
    setForm({
      title: product.title,
      image: product.image || "",
      base_price: product.base_price,
      gary_id: product.gary_id || "",
      bin_location: product.bin_location || "",
      metadata: meta,
    });
    setDialogOpen(true);
  };

  const handleSave = async () => {
    if (!form.title.trim()) {
      toast.error("Title is required");
      return;
    }
    setSaving(true);
    try {
      if (editing) {
        await productsAPI.update(editing.id, form);
        toast.success("Product updated");
      } else {
        await productsAPI.create(form);
        toast.success("Product created");
      }
      setDialogOpen(false);
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.detail || "Save failed");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this product?")) return;
    try {
      await productsAPI.delete(id);
      toast.success("Product deleted");
      loadData();
    } catch {
      toast.error("Delete failed");
    }
  };

  const filtered = products.filter((p) =>
    p.title.toLowerCase().includes(search.toLowerCase())
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <Loader2 className="w-6 h-6 animate-spin text-zinc-500" />
      </div>
    );
  }

  return (
    <div className="min-h-screen" data-testid="admin-products-page">
      {/* Header */}
      <div className="px-6 lg:px-8 py-8 border-b border-zinc-800/60 flex items-center justify-between gap-4">
        <div>
          <h3 className="text-xs font-bold tracking-widest uppercase text-zinc-500">
            Inventory
          </h3>
          <h1 className="text-2xl lg:text-3xl font-bold tracking-tight uppercase text-white mt-1">
            Products
          </h1>
        </div>
        <div className="flex items-center gap-3">
          <div className="relative hidden sm:block">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-600" />
            <Input
              data-testid="admin-product-search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search..."
              className="pl-10 bg-zinc-950 border-zinc-800 rounded-sm h-9 text-white text-sm w-48"
            />
          </div>
          <Button
            data-testid="add-product-button"
            onClick={openCreate}
            className="bg-white text-black hover:bg-zinc-200 rounded-sm font-bold uppercase tracking-wider text-xs h-9"
          >
            <Plus className="w-4 h-4 mr-1" />
            Add Product
          </Button>
        </div>
      </div>

      {/* Table */}
      <div className="px-6 lg:px-8 py-6">
        {filtered.length === 0 ? (
          <div className="text-center py-20">
            <Package className="w-12 h-12 text-zinc-700 mx-auto mb-4" strokeWidth={1.5} />
            <p className="text-zinc-500 uppercase tracking-wider text-sm">No products</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full" data-testid="products-table">
              <thead>
                <tr className="border-b border-zinc-800/60">
                  <th className="text-left py-3 text-[10px] font-bold tracking-widest uppercase text-zinc-600">
                    Image
                  </th>
                  <th className="text-left py-3 text-[10px] font-bold tracking-widest uppercase text-zinc-600">
                    Title
                  </th>
                  <th className="text-left py-3 text-[10px] font-bold tracking-widest uppercase text-zinc-600">
                    Price
                  </th>
                  <th className="text-left py-3 text-[10px] font-bold tracking-widest uppercase text-zinc-600">
                    Gary ID
                  </th>
                  <th className="text-left py-3 text-[10px] font-bold tracking-widest uppercase text-zinc-600">
                    Bin
                  </th>
                  <th className="text-right py-3 text-[10px] font-bold tracking-widest uppercase text-zinc-600">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((product) => (
                  <tr
                    key={product.id}
                    className="border-b border-zinc-800/30 hover:bg-zinc-900/30 transition-colors duration-200"
                    data-testid={`admin-product-row-${product.id}`}
                  >
                    <td className="py-3">
                      <div className="w-12 h-12 rounded-sm overflow-hidden bg-zinc-900">
                        <img
                          src={product.image}
                          alt={product.title}
                          className="w-full h-full object-cover"
                          loading="lazy"
                        />
                      </div>
                    </td>
                    <td className="py-3">
                      <p className="text-sm font-semibold text-white uppercase tracking-wide">
                        {product.title}
                      </p>
                    </td>
                    <td className="py-3 font-mono text-sm text-zinc-400">
                      ${product.base_price?.toFixed(2)}
                    </td>
                    <td className="py-3 font-mono text-xs text-zinc-500">
                      {product.gary_id}
                    </td>
                    <td className="py-3 font-mono text-xs text-zinc-500">
                      {product.bin_location}
                    </td>
                    <td className="py-3 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          data-testid={`edit-product-${product.id}`}
                          onClick={() => openEdit(product)}
                          variant="ghost"
                          size="sm"
                          className="text-zinc-500 hover:text-white h-8 w-8 p-0"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </Button>
                        <Button
                          data-testid={`delete-product-${product.id}`}
                          onClick={() => handleDelete(product.id)}
                          variant="ghost"
                          size="sm"
                          className="text-zinc-500 hover:text-red-500 h-8 w-8 p-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="bg-zinc-950 border border-zinc-800 rounded-sm sm:max-w-[600px]" data-testid="product-dialog">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold tracking-tight uppercase text-white">
              {editing ? "Edit Product" : "New Product"}
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4 mt-4 max-h-[60vh] overflow-y-auto pr-2">
            <div>
              <Label className="text-xs font-bold tracking-widest uppercase text-zinc-500">Title</Label>
              <Input
                data-testid="product-title-input"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="mt-1 bg-zinc-950 border-zinc-800 rounded-sm h-10 text-white"
              />
            </div>

            <div>
              <Label className="text-xs font-bold tracking-widest uppercase text-zinc-500">Image URL</Label>
              <Input
                data-testid="product-image-input"
                value={form.image}
                onChange={(e) => setForm({ ...form, image: e.target.value })}
                className="mt-1 bg-zinc-950 border-zinc-800 rounded-sm h-10 text-white"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="text-xs font-bold tracking-widest uppercase text-zinc-500">Base Price</Label>
                <Input
                  data-testid="product-price-input"
                  type="number"
                  value={form.base_price}
                  onChange={(e) => setForm({ ...form, base_price: parseFloat(e.target.value) || 0 })}
                  className="mt-1 bg-zinc-950 border-zinc-800 rounded-sm h-10 text-white font-mono"
                />
              </div>
              <div>
                <Label className="text-xs font-bold tracking-widest uppercase text-zinc-500">Gary ID</Label>
                <Input
                  data-testid="product-gary-id-input"
                  value={form.gary_id}
                  onChange={(e) => setForm({ ...form, gary_id: e.target.value })}
                  className="mt-1 bg-zinc-950 border-zinc-800 rounded-sm h-10 text-white font-mono"
                />
              </div>
            </div>

            <div>
              <Label className="text-xs font-bold tracking-widest uppercase text-zinc-500">Bin Location</Label>
              <Input
                data-testid="product-bin-input"
                value={form.bin_location}
                onChange={(e) => setForm({ ...form, bin_location: e.target.value })}
                className="mt-1 bg-zinc-950 border-zinc-800 rounded-sm h-10 text-white font-mono"
              />
            </div>

            {/* Dynamic Metadata Fields from Schema */}
            {schemaKeys.length > 0 && (
              <div className="border-t border-zinc-800/60 pt-4 mt-4">
                <p className="text-[10px] font-bold tracking-widest uppercase text-zinc-600 mb-3">
                  Custom Metadata
                </p>
                <div className="grid grid-cols-2 gap-3">
                  {schemaKeys.map((key) => (
                    <div key={key.key_name}>
                      <Label className="text-xs font-bold tracking-widest uppercase text-zinc-500">
                        {key.label}
                      </Label>
                      <Input
                        data-testid={`metadata-${key.key_name}`}
                        value={form.metadata[key.key_name] || ""}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            metadata: {
                              ...form.metadata,
                              [key.key_name]: e.target.value,
                            },
                          })
                        }
                        className="mt-1 bg-zinc-950 border-zinc-800 rounded-sm h-9 text-white text-sm"
                        placeholder={key.label}
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="flex justify-end gap-2 mt-4">
            <Button
              data-testid="cancel-product-dialog"
              onClick={() => setDialogOpen(false)}
              variant="outline"
              className="border-zinc-700 text-zinc-400 hover:bg-zinc-900 hover:text-white rounded-sm uppercase tracking-wider text-xs"
            >
              Cancel
            </Button>
            <Button
              data-testid="save-product-button"
              onClick={handleSave}
              disabled={saving}
              className="bg-white text-black hover:bg-zinc-200 rounded-sm font-bold uppercase tracking-wider text-xs"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : editing ? "Update" : "Create"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
