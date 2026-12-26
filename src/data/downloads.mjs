const repository = "https://maven.kycraft.cn";
const group = "cn.kycraft.lattice";
const artifact = "lattice";
const artifactPath = `${group.replaceAll(".", "/")}/${artifact}`;
const mavenUrl = `${repository}/maven/nightly`;

const baseUrl = `${mavenUrl}/${artifactPath}`;
export const metadataUrl = `${baseUrl}/maven-metadata.xml`;
export const versionsUrl = `${repository}/browse/nightly/${artifactPath}/`;

export async function loadVersions(signal) {
  // Maven allows the production origin. Use Vite's fixed metadata route on loopback.
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname);
  const response = await fetch(local ? "/nightly/maven-metadata.xml" : metadataUrl, { signal, cache: "no-store" });
  if (!response.ok) throw new Error(`Maven metadata: HTTP ${response.status}`);

  const xml = new DOMParser().parseFromString(await response.text(), "application/xml");
  const valid = (value) => /^[\w.+-]+-nightly-[\w.+-]+$/.test(value);
  const latest = xml.querySelector("metadata > versioning > latest")?.textContent.trim();
  const versions = new Set();
  if (latest && valid(latest)) versions.add(latest);
  const entries = xml.querySelectorAll("metadata > versioning > versions > version");
  for (const entry of Array.from(entries).reverse()) {
    const version = entry.textContent.trim();
    if (valid(version)) versions.add(version);
  }
  if (xml.querySelector("parsererror") || !versions.size) throw new Error("Invalid Nightly metadata");
  return [...versions];
}

export function downloadFor(version) {
  const commit = version.match(/-([a-f0-9]{7,40})$/i)?.[1];
  return {
    sourceUrl: commit ? `https://github.com/LatticeTeam/Lattice/commit/${commit}` : null,
    jarUrl: `${baseUrl}/${version}/${artifact}-${version}.jar`
  };
}

export const mavenSetupTabs = (version) => [
  {
    id: "gradle",
    label: "Gradle Kotlin DSL",
    lang: "kotlin",
    filename: "build.gradle.kts",
    code: `repositories {
    maven {
        url = uri("${mavenUrl}")
        content { includeGroup("${group}") }
    }
}

dependencies {
    implementation("${group}:${artifact}:${version}")
}`
  },
  {
    id: "maven",
    label: "Maven",
    lang: "xml",
    filename: "pom.xml",
    code: `<repositories>
    <repository>
        <id>kycraft-nightly</id>
        <url>${mavenUrl}</url>
    </repository>
</repositories>

<dependencies>
    <dependency>
        <groupId>${group}</groupId>
        <artifactId>${artifact}</artifactId>
        <version>${version}</version>
    </dependency>
</dependencies>`
  }
];
