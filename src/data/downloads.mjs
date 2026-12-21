const repository = "https://maven.kycraft.cn";
const group = "cn.kycraft.lattice";
const artifact = "lattice";
const version = "1.0.0-nightly-7f9a7ec69220";
const artifactPath = `${group.replaceAll(".", "/")}/${artifact}`;
const mavenUrl = `${repository}/maven/nightly`;

export const LATTICE_DOWNLOAD = {
  group,
  artifact,
  version,
  mavenUrl,
  versionsUrl: `${repository}/browse/nightly/${artifactPath}/`,
  sourceUrl: "https://github.com/LatticeTeam/Lattice/commit/7f9a7ec6922035e766f1233ce4dbf1eca7941eee",
  jarUrl: `${mavenUrl}/${artifactPath}/${version}/${artifact}-${version}.jar`
};

export const MAVEN_SETUP_TABS = [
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
