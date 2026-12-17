import { useEffect, useImperativeHandle, useMemo, useRef, type ComponentType, type Ref } from "react";
import { View } from "react-native";
import type { WebViewMessageEvent, WebViewProps } from "react-native-webview";

/**
 * Web build of the embedded page used for maps and video. The page runs in a
 * sandboxed frame with no access to the app's own storage, and talks to the app
 * through the same postMessage / injectJavaScript calls as on a phone.
 */
export interface WebViewHandle {
  postMessage: (data: string) => void;
  injectJavaScript: (script: string) => void;
  reload: () => void;
}
export type { WebViewMessageEvent };

const RUN_PREFIX = "__gp_run__:";
const BRIDGE = `<script>(function(){var P=${JSON.stringify(RUN_PREFIX)};
window.ReactNativeWebView={postMessage:function(d){parent.postMessage({gpEmbed:true,data:String(d)},"*")}};
window.addEventListener("message",function(e){if(typeof e.data==="string"&&e.data.indexOf(P)===0){e.stopImmediatePropagation();try{(0,eval)(e.data.slice(P.length))}catch(_){}}});
})();</script>`;

function withBridge(html: string): string {
  const head = /<head[^>]*>/i.exec(html);
  if (!head) return BRIDGE + html;
  const at = head.index + head[0].length;
  return html.slice(0, at) + BRIDGE + html.slice(at);
}

type Props = WebViewProps & { ref?: Ref<WebViewHandle> };

function WebFrame({ source, style, onMessage, onLoadEnd, ref }: Props) {
  const frameRef = useRef<HTMLIFrameElement>(null);
  const html = source && "html" in source ? source.html : "";
  const doc = useMemo(() => withBridge(html), [html]);

  useImperativeHandle(ref, () => ({
    postMessage: (data) => frameRef.current?.contentWindow?.postMessage(data, "*"),
    injectJavaScript: (script) => frameRef.current?.contentWindow?.postMessage(RUN_PREFIX + script, "*"),
    reload: () => {
      if (frameRef.current) frameRef.current.srcdoc = doc;
    },
  }));

  useEffect(() => {
    const listener = (event: MessageEvent) => {
      if (event.source !== frameRef.current?.contentWindow) return;
      const payload = event.data as { gpEmbed?: boolean; data?: string } | null;
      if (!payload || payload.gpEmbed !== true || typeof payload.data !== "string") return;
      onMessage?.({ nativeEvent: { data: payload.data } } as unknown as WebViewMessageEvent);
    };
    window.addEventListener("message", listener);
    return () => window.removeEventListener("message", listener);
  }, [onMessage]);

  return (
    <View style={style}>
      <iframe
        ref={frameRef}
        srcDoc={doc}
        title="Embedded content"
        sandbox="allow-scripts"
        allow="autoplay; fullscreen"
        style={frameStyle}
        onLoad={() => (onLoadEnd as (() => void) | undefined)?.()}
      />
    </View>
  );
}

const frameStyle = { position: "absolute", inset: 0, width: "100%", height: "100%", border: "none" } as const;

export const WebView = WebFrame as ComponentType<Props>;
