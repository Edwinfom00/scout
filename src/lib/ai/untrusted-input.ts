export function wrapUntrusted(tag: string, value: string) {
  return `<${tag}>\n${value.replaceAll(`</${tag}>`, "")}\n</${tag}>`;
}
