import { createFileRoute } from "@tanstack/react-router";
import { CheckCircle2, Loader2, Trash2 } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";

import { PageHeader } from "@/components/app/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAiSettings } from "@/hooks/use-ai";
import { AiError, EMPTY_SETTINGS, isConnected, listTextModels } from "@/lib/ai";

export const Route = createFileRoute("/settings")({
  head: () => ({
    meta: [
      { title: "Settings · AI Workplace Productivity Assistant" },
      { name: "description", content: "Connect your own OpenAI API key and choose the AI model." },
      { property: "og:title", content: "Settings · AI Workplace Productivity Assistant" },
      { property: "og:description", content: "Connect your own OpenAI API key and choose the AI model." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: SettingsPage,
});

function SettingsPage() {
  const [settings, setSettings, hydrated] = useAiSettings();
  const [keyInput, setKeyInput] = useState("");
  const [models, setModels] = useState<string[]>([]);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (hydrated) setKeyInput(settings.apiKey);
    // Only when the saved value first loads.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated]);

  const connected = isConnected(settings);
  const options = models.length > 0 ? models : settings.model ? [settings.model] : [];

  const connect = async (event: FormEvent) => {
    event.preventDefault();
    setChecking(true);
    setError(null);
    try {
      const found = await listTextModels(keyInput);
      if (found.length === 0) {
        setError("This key works, but it has no text models available.");
        return;
      }
      setModels(found);
      const model = found.includes(settings.model) ? settings.model : (found[0] ?? "");
      setSettings({ apiKey: keyInput.trim(), model });
      toast.success("AI connected");
    } catch (err) {
      setError(err instanceof AiError ? err.message : "Couldn't check this key. Please try again.");
    } finally {
      setChecking(false);
    }
  };

  const disconnect = () => {
    setSettings(EMPTY_SETTINGS);
    setKeyInput("");
    setModels([]);
    setError(null);
    toast.success("Key removed from this browser");
  };

  return (
    <>
      <PageHeader
        eyebrow="Settings"
        title="AI connection"
        description="This app uses your own OpenAI API key. It is saved only in this browser and sent only to OpenAI when you generate."
      />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <form onSubmit={connect} className="panel space-y-5 p-6 sm:p-8">
          <div className="space-y-2">
            <Label htmlFor="api-key">OpenAI API key</Label>
            <Input
              id="api-key"
              type="password"
              autoComplete="off"
              placeholder="sk-..."
              value={keyInput}
              onChange={(e) => setKeyInput(e.target.value)}
            />
            <p className="text-xs text-muted-foreground">
              Create one in your OpenAI account under API keys. Usage is billed by OpenAI to that
              account.
            </p>
          </div>

          {error && (
            <p role="alert" className="rounded-xl bg-blush px-3 py-2 text-sm font-medium">
              {error}
            </p>
          )}

          <div className="flex flex-wrap gap-3">
            <Button type="submit" className="rounded-full" disabled={checking || !keyInput.trim()}>
              {checking && <Loader2 className="animate-spin" aria-hidden />}
              {checking ? "Checking…" : connected ? "Check and save again" : "Connect"}
            </Button>
            {settings.apiKey && (
              <Button type="button" variant="outline" className="rounded-full" onClick={disconnect}>
                <Trash2 aria-hidden />
                Remove key
              </Button>
            )}
          </div>

          {connected && (
            <div className="space-y-2 border-t pt-5">
              <Label htmlFor="model">Model</Label>
              <Select
                value={settings.model}
                onValueChange={(model) => setSettings({ ...settings, model })}
              >
                <SelectTrigger id="model" className="w-full sm:w-72">
                  <SelectValue placeholder="Choose a model" />
                </SelectTrigger>
                <SelectContent>
                  {options.map((id) => (
                    <SelectItem key={id} value={id}>
                      {id}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">
                {models.length > 0
                  ? "These are the text models your key can use."
                  : "Press “Check and save again” to load every model your key can use."}
              </p>
            </div>
          )}
        </form>

        <div className="panel h-fit space-y-3 p-6 sm:p-8">
          <div className="flex items-center gap-2">
            <CheckCircle2 className={connected ? "size-5 text-butter-ink" : "size-5 text-muted-foreground"} aria-hidden />
            <h2 className="text-lg font-semibold">{connected ? "Connected" : "Not connected"}</h2>
          </div>
          <p className="text-sm text-muted-foreground">
            {connected
              ? `Emails, summaries and plans are generated live with ${settings.model}.`
              : "Until a working key is saved, the tools will not generate anything. There are no canned or template results."}
          </p>
          <ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground">
            <li>Your key and your work stay in this browser.</li>
            <li>Anyone using this browser profile can use the saved key.</li>
            <li>Clearing site data removes everything.</li>
          </ul>
        </div>
      </div>
    </>
  );
}
