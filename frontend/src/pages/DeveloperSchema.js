import { useState, useEffect, useCallback } from "react";
import { schemaAPI } from "../lib/api";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../components/ui/select";
import { toast } from "sonner";
import { Plus, Trash2, Loader2, Database, Code2 } from "lucide-react";

const KEY_TYPES = ["text", "number", "boolean", "date", "url"];

export default function DeveloperSchema() {
  const [keys, setKeys] = useState([]);
  const [loading, setLoading] = useState(true);
  const [newKey, setNewKey] = useState({ key_name: "", key_type: "text", label: "", required: false });
  const [adding, setAdding] = useState(false);

  const loadKeys = useCallback(async () => {
    try {
      const res = await schemaAPI.getKeys();
      setKeys(res.data);
    } catch {
      toast.error("Failed to load schema keys");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadKeys();
  }, [loadKeys]);

  const handleAdd = async () => {
    if (!newKey.key_name.trim()) {
      toast.error("Key name is required");
      return;
    }
    if (!/^[a-z_][a-z0-9_]*$/.test(newKey.key_name)) {
      toast.error("Key must be lowercase with underscores only");
      return;
    }
    setAdding(true);
    try {
      await schemaAPI.createKey(newKey);
      toast.success(`Key "${newKey.key_name}" created`);
      setNewKey({ key_name: "", key_type: "text", label: "", required: false });
      loadKeys();
    } catch (err) {
      toast.error(err.response?.data?.detail || "Failed to create key");
    } finally {
      setAdding(false);
    }
  };

  const handleDelete = async (id, name) => {
    if (!window.confirm(`Delete key "${name}"? This won't remove existing product data.`)) return;
    try {
      await schemaAPI.deleteKey(id);
      toast.success(`Key "${name}" deleted`);
      loadKeys();
    } catch {
      toast.error("Delete failed");
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <Loader2 className="w-6 h-6 animate-spin text-zinc-500" />
      </div>
    );
  }

  return (
    <div className="min-h-screen" data-testid="developer-schema-page">
      {/* Header */}
      <div className="px-6 lg:px-8 py-8 border-b border-zinc-800/60">
        <h3 className="text-xs font-bold tracking-widest uppercase text-zinc-500">
          Developer Tools
        </h3>
        <h1 className="text-2xl lg:text-3xl font-bold tracking-tight uppercase text-white mt-1">
          Schema Manager
        </h1>
        <p className="text-sm text-zinc-500 mt-2 max-w-xl">
          Define custom metadata fields for the products collection. Keys added here will appear as editable fields in the Admin product form.
        </p>
      </div>

      <div className="px-6 lg:px-8 py-8 max-w-4xl">
        {/* Add New Key */}
        <div className="border border-zinc-800/60 rounded-sm p-6 mb-8" data-testid="add-schema-key-form">
          <div className="flex items-center gap-2 mb-5">
            <Code2 className="w-4 h-4 text-red-500" strokeWidth={1.5} />
            <h2 className="text-sm font-bold tracking-widest uppercase text-white">
              Add Metadata Key
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <Label className="text-xs font-bold tracking-widest uppercase text-zinc-500">
                Key Name
              </Label>
              <Input
                data-testid="schema-key-name-input"
                value={newKey.key_name}
                onChange={(e) =>
                  setNewKey({ ...newKey, key_name: e.target.value.toLowerCase().replace(/\s+/g, "_") })
                }
                placeholder="e.g. material_type"
                className="mt-1 bg-zinc-950 border-zinc-800 rounded-sm h-10 text-white font-mono text-sm"
              />
            </div>

            <div>
              <Label className="text-xs font-bold tracking-widest uppercase text-zinc-500">
                Display Label
              </Label>
              <Input
                data-testid="schema-key-label-input"
                value={newKey.label}
                onChange={(e) => setNewKey({ ...newKey, label: e.target.value })}
                placeholder="e.g. Material Type"
                className="mt-1 bg-zinc-950 border-zinc-800 rounded-sm h-10 text-white text-sm"
              />
            </div>

            <div>
              <Label className="text-xs font-bold tracking-widest uppercase text-zinc-500">
                Type
              </Label>
              <Select
                value={newKey.key_type}
                onValueChange={(val) => setNewKey({ ...newKey, key_type: val })}
              >
                <SelectTrigger
                  className="mt-1 bg-zinc-950 border-zinc-800 rounded-sm h-10 text-white text-sm"
                  data-testid="schema-key-type-select"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-zinc-950 border-zinc-800">
                  {KEY_TYPES.map((t) => (
                    <SelectItem key={t} value={t} className="text-sm uppercase">
                      {t}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-end">
              <Button
                data-testid="add-schema-key-button"
                onClick={handleAdd}
                disabled={adding}
                className="w-full bg-white text-black hover:bg-zinc-200 rounded-sm font-bold uppercase tracking-wider text-xs h-10"
              >
                {adding ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <>
                    <Plus className="w-4 h-4 mr-1" />
                    Add Key
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>

        {/* Existing Keys */}
        <div>
          <div className="flex items-center gap-2 mb-4">
            <Database className="w-4 h-4 text-zinc-500" strokeWidth={1.5} />
            <h2 className="text-sm font-bold tracking-widest uppercase text-zinc-400">
              Active Schema Keys ({keys.length})
            </h2>
          </div>

          {keys.length === 0 ? (
            <div className="text-center py-12 border border-dashed border-zinc-800 rounded-sm">
              <Database className="w-8 h-8 text-zinc-700 mx-auto mb-3" strokeWidth={1.5} />
              <p className="text-zinc-600 text-sm uppercase tracking-wider">
                No custom keys defined
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {keys.map((key) => (
                <div
                  key={key.id}
                  className="flex items-center justify-between px-5 py-3 border border-zinc-800/60 rounded-sm hover:bg-zinc-900/30 transition-colors duration-200"
                  data-testid={`schema-key-row-${key.key_name}`}
                >
                  <div className="flex items-center gap-6">
                    <code className="text-sm font-mono text-white bg-zinc-900 px-2 py-1 rounded-sm">
                      {key.key_name}
                    </code>
                    <span className="text-sm text-zinc-400">{key.label}</span>
                    <span className="text-[10px] font-bold tracking-widest uppercase text-zinc-600 bg-zinc-900 px-2 py-0.5 rounded-sm">
                      {key.key_type}
                    </span>
                    {key.required && (
                      <span className="text-[10px] font-bold tracking-widest uppercase text-red-500">
                        Required
                      </span>
                    )}
                  </div>
                  <Button
                    data-testid={`delete-schema-key-${key.key_name}`}
                    onClick={() => handleDelete(key.id, key.key_name)}
                    variant="ghost"
                    size="sm"
                    className="text-zinc-500 hover:text-red-500 h-8 w-8 p-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Schema Preview */}
        <div className="mt-10 border border-zinc-800/60 rounded-sm p-6">
          <h2 className="text-sm font-bold tracking-widest uppercase text-zinc-400 mb-4">
            Schema Preview
          </h2>
          <pre className="bg-zinc-950 border border-zinc-800 rounded-sm p-4 text-xs font-mono text-zinc-400 overflow-x-auto">
            {JSON.stringify(
              {
                products: {
                  id: "uuid",
                  title: "string",
                  image: "string",
                  base_price: "number",
                  gary_id: "string",
                  bin_location: "string",
                  sizes: ["XS", "S", "M", "L", "XL", "2XL", "3XL"],
                  metadata: Object.fromEntries(
                    keys.map((k) => [k.key_name, `<${k.key_type}>`])
                  ),
                },
              },
              null,
              2
            )}
          </pre>
        </div>
      </div>
    </div>
  );
}
