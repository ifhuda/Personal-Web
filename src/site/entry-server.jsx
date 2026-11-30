import { renderToString } from "react-dom/server";
import { StaticRouter } from "react-router";
import content from "virtual:content";
import App from "./App.jsx";
import { getMeta, renderHead } from "./meta.js";

export { content };

export function render(url) {
  const html = renderToString(
    <StaticRouter location={url}>
      <App content={content} syncTitle={false} />
    </StaticRouter>
  );
  const meta = getMeta(url, content);
  return { html, head: renderHead(meta, content.settings), meta };
}
