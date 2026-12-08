import { CASE_VERSION, FUTURE_FRONTDESK_CASE, buildFutureFrontdeskQueries } from "./core.mjs";

export const STUDIO_PORT = 4327;
export const STUDIO_ID = "geo-evidence-studio-orca";
const ID = /^[a-z0-9][a-z0-9_-]{0,79}$/;
const DOMAIN = /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z0-9][a-z0-9-]{0,61}[a-z0-9]$/;

function text(value, label, max) {
  if (typeof value !== "string" || !value.trim() || value.length > max) throw new Error(`${label} 必须为 1–${max} 字符`);
  return value.trim();
}

function identifier(value, label) {
  if (typeof value !== "string" || !ID.test(value)) throw new Error(`${label} 只能使用小写字母、数字、下划线或连字符`);
  return value;
}

function list(value = [], label) {
  if (!Array.isArray(value) || value.length > 100) throw new Error(`${label} 必须是至多 100 项的数组`);
  return [...new Set(value.map((entry) => text(entry, label, 300)))];
}

function domains(value, label) {
  return list(value, label).map((domain) => {
    const normalized = domain.toLowerCase();
    if (!DOMAIN.test(normalized)) throw new Error(`${label} 应填写域名`);
    return normalized;
  });
}

export function operatorProject(input) {
  const id = identifier(input?.id, "案例 ID");
  if (id === FUTURE_FRONTDESK_CASE.id) throw new Error("该案例 ID 保留给隔离夹具");
  const brand = input.brand;
  const canonicalName = text(brand?.canonicalName, "品牌名称", 160);
  const inputs = input.queries;
  if (!Array.isArray(inputs) || inputs.length < 1 || inputs.length > 1000) throw new Error("请提供 1–1000 条已确认问题");
  const used = new Set();
  const queries = inputs.map((item) => {
    const queryId = identifier(item?.id, "问题 ID");
    if (used.has(queryId)) throw new Error(`问题 ID 重复：${queryId}`);
    used.add(queryId);
    const category = identifier(item.category ?? "brand", "问题类别");
    const priority = item.priority ?? "P1";
    if (!["P0", "P1", "P2"].includes(priority) || (item.risk !== undefined && typeof item.risk !== "boolean")) {
      throw new Error(`问题 ${queryId} 的优先级或风险标记无效`);
    }
    return {
      id: queryId, text: text(item.text, "问题", 4000), category,
      categoryLabel: text(item.categoryLabel ?? category, "类别名称", 120),
      priority, risk: item.risk ?? false,
      product: item.product === undefined ? null : text(item.product, "产品", 160),
      status: "confirmed", source: "operator",
    };
  });
  const profile = {
    id, name: text(input.name, "项目名称", 160),
    brand: {
      canonicalName,
      aliases: [...new Set([...list(brand.aliases, "品牌别名"), canonicalName])].sort((a, b) => b.length - a.length),
      shortAlias: brand.shortAlias === undefined ? null : text(brand.shortAlias, "短别名", 80),
      shortAliasContextTerms: list(brand.shortAliasContextTerms, "消歧词"),
      ownedDomains: domains(brand.ownedDomains, "自有域名"),
    },
    competitors: list(input.competitors, "竞品名称").filter((name) => name !== canonicalName),
    negativeDomains: domains(input.negativeDomains, "风险域名"),
    positiveTerms: list(input.positiveTerms, "正面词"),
    negativeTerms: list(input.negativeTerms, "负面词"),
    sourceNotes: list(input.sourceNotes, "事实来源"),
  };
  return { mode: "configured", version: `${id}/v1`, profile, queries };
}

export function testProject() {
  return {
    mode: "fixture", version: CASE_VERSION, profile: FUTURE_FRONTDESK_CASE,
    queries: buildFutureFrontdeskQueries(FUTURE_FRONTDESK_CASE),
  };
}
