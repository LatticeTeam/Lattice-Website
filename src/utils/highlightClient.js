import hljs from "highlight.js/lib/core";
import java from "highlight.js/lib/languages/java";
import groovy from "highlight.js/lib/languages/groovy";
import javascript from "highlight.js/lib/languages/javascript";
import json from "highlight.js/lib/languages/json";
import kotlin from "highlight.js/lib/languages/kotlin";
import xml from "highlight.js/lib/languages/xml";

hljs.registerLanguage("java", java);
hljs.registerLanguage("groovy", groovy);
hljs.registerLanguage("javascript", javascript);
hljs.registerLanguage("json", json);
hljs.registerLanguage("kotlin", kotlin);
hljs.registerLanguage("xml", xml);

export function highlightClientCode(code, lang = "java") {
  if (!hljs.getLanguage(lang)) {
    return code.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
  }
  return hljs.highlight(code, { language: lang, ignoreIllegals: true }).value;
}
