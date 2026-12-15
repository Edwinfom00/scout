import { OPPORTUNITY_LIMITS } from "@/modules/opportunity-index/constants/opportunity"
import { containsTerm, foldKey } from "@/modules/opportunity-index/server/normalization/text"

const SKILL_VOCABULARY: ReadonlyArray<readonly [string, readonly string[]]> = [
  ["JavaScript", ["javascript", "js", "ecmascript"]],
  ["TypeScript", ["typescript", "ts"]],
  ["React", ["react", "reactjs", "react js"]],
  ["Next.js", ["next js", "nextjs"]],
  ["Vue", ["vue", "vuejs", "vue js"]],
  ["Angular", ["angular", "angularjs"]],
  ["Svelte", ["svelte", "sveltekit"]],
  ["Node.js", ["node js", "nodejs", "node"]],
  ["Express", ["express", "expressjs"]],
  ["NestJS", ["nestjs", "nest js"]],
  ["Python", ["python"]],
  ["Django", ["django"]],
  ["Flask", ["flask"]],
  ["FastAPI", ["fastapi"]],
  ["Java", ["java"]],
  ["Spring", ["spring", "spring boot"]],
  ["Kotlin", ["kotlin"]],
  ["Scala", ["scala"]],
  ["Go", ["go", "golang", "go lang"]],
  ["Rust", ["rust"]],
  ["C#", ["c#", "csharp", "c sharp"]],
  [".NET", ["net", "dotnet", "asp net"]],
  ["C++", ["c++", "cpp"]],
  ["Ruby", ["ruby"]],
  ["Ruby on Rails", ["rails", "ruby on rails"]],
  ["PHP", ["php"]],
  ["Laravel", ["laravel"]],
  ["Swift", ["swift"]],
  ["Objective-C", ["objective c"]],
  ["Elixir", ["elixir"]],
  ["SQL", ["sql"]],
  ["PostgreSQL", ["postgresql", "postgres", "psql"]],
  ["MySQL", ["mysql"]],
  ["MongoDB", ["mongodb", "mongo"]],
  ["Redis", ["redis"]],
  ["Elasticsearch", ["elasticsearch", "opensearch"]],
  ["Kafka", ["kafka"]],
  ["GraphQL", ["graphql"]],
  ["REST", ["rest api", "restful", "rest apis"]],
  ["gRPC", ["grpc"]],
  ["AWS", ["aws", "amazon web services"]],
  ["GCP", ["gcp", "google cloud", "google cloud platform"]],
  ["Azure", ["azure", "microsoft azure"]],
  ["Docker", ["docker"]],
  ["Kubernetes", ["kubernetes", "k8s"]],
  ["Terraform", ["terraform"]],
  ["CI/CD", ["ci cd", "cicd", "continuous integration", "continuous delivery"]],
  ["Linux", ["linux"]],
  ["Git", ["git"]],
  ["HTML", ["html", "html5"]],
  ["CSS", ["css", "css3"]],
  ["Tailwind CSS", ["tailwind", "tailwind css", "tailwindcss"]],
  ["Figma", ["figma"]],
  ["Sketch", ["sketch"]],
  ["User research", ["user research", "ux research"]],
  ["Design systems", ["design system", "design systems"]],
  ["Prototyping", ["prototyping"]],
  ["Machine learning", ["machine learning", "ml"]],
  ["Deep learning", ["deep learning"]],
  ["PyTorch", ["pytorch"]],
  ["TensorFlow", ["tensorflow"]],
  ["LLM", ["llm", "llms", "large language models"]],
  ["NLP", ["nlp", "natural language processing"]],
  ["Data analysis", ["data analysis", "data analytics"]],
  ["Pandas", ["pandas"]],
  ["Spark", ["spark", "apache spark", "pyspark"]],
  ["Airflow", ["airflow"]],
  ["dbt", ["dbt"]],
  ["Snowflake", ["snowflake"]],
  ["Tableau", ["tableau"]],
  ["Power BI", ["power bi", "powerbi"]],
  ["Excel", ["excel"]],
  ["Salesforce", ["salesforce"]],
  ["SEO", ["seo"]],
  ["Product management", ["product management"]],
  ["Agile", ["agile", "scrum", "kanban"]],
  ["Project management", ["project management"]],
  ["Testing", ["unit testing", "test automation", "automated testing"]],
  ["Cypress", ["cypress"]],
  ["Playwright", ["playwright"]],
  ["Jest", ["jest"]],
  ["iOS", ["ios"]],
  ["Android", ["android"]],
  ["React Native", ["react native"]],
  ["Flutter", ["flutter"]],
  ["Security", ["security engineering", "application security", "appsec"]],
  ["Accounting", ["accounting", "comptabilite"]],
  ["Customer support", ["customer support", "customer service"]],
  ["Sales", ["b2b sales", "saas sales"]],
]

const AMBIGUOUS_ALIASES = new Set(["go", "rest", "spring", "swift", "rust", "node", "net", "sketch", "ts", "js", "ml", "git", "excel"])

const CONTEXT_SENSITIVE = /\b(experience|knowledge|proficien\w*|familiar\w*|skills?|stack|using|with|in)\b/

function matchesSkill(folded: string, aliases: readonly string[]) {
  return aliases.some((alias) => {
    if (!containsTerm(folded, alias)) return false
    if (!AMBIGUOUS_ALIASES.has(foldKey(alias))) return true
    return CONTEXT_SENSITIVE.test(folded)
  })
}

export function detectSkills(text: string | null | undefined): string[] {
  if (!text) return []
  const found: string[] = []
  const lines = text.split("\n").map(foldKey)
  for (const [skill, aliases] of SKILL_VOCABULARY) {
    if (lines.some((line) => matchesSkill(line, aliases))) found.push(skill)
    if (found.length >= OPPORTUNITY_LIMITS.skills) break
  }
  return found
}

export function splitSkills(
  title: string,
  requirements: readonly string[],
  preferred: readonly string[],
  fullText: string | null,
): { required: string[]; preferred: string[] } {
  const preferredSkills = detectSkills(preferred.join("\n"))
  const requirementSkills = detectSkills([title, ...requirements].join("\n"))
  const fallback = requirements.length === 0 ? detectSkills(fullText) : []
  const required = [...new Set([...requirementSkills, ...fallback])].filter((skill) => !preferredSkills.includes(skill) || requirementSkills.includes(skill))
  return {
    required: required.slice(0, OPPORTUNITY_LIMITS.skills),
    preferred: preferredSkills.filter((skill) => !required.includes(skill)).slice(0, OPPORTUNITY_LIMITS.skills),
  }
}
