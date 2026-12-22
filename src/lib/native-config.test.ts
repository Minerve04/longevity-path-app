import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { APP_VERSION } from "@/lib/version";

const read = (path: string) => readFileSync(path, "utf8");

describe("projets Android et iPhone", () => {
  it("affichent la même version que l'appli", () => {
    expect(read("android/app/build.gradle")).toContain(`versionName "${APP_VERSION}"`);
    expect(read("ios/App/App.xcodeproj/project.pbxproj")).toContain(`MARKETING_VERSION = ${APP_VERSION};`);
  });

  it("n'ont ni alarme exacte ni sauvegarde Google", () => {
    const manifest = read("android/app/src/main/AndroidManifest.xml");
    expect(manifest).toContain('android:launchMode="singleTop"');
    expect(manifest).toContain('android:allowBackup="false"');
    for (const name of ["SCHEDULE_EXACT_ALARM", "USE_EXACT_ALARM"]) {
      expect(manifest).toMatch(new RegExp(`${name}"\\s+tools:node="remove"`));
    }
  });
});
