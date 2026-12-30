import typescriptEslint from "@typescript-eslint/eslint-plugin";
import prettier from "eslint-plugin-prettier";
import tsParser from "@typescript-eslint/parser";
import { includeIgnoreFile } from "@eslint/compat";
import path from "node:path";
import { fileURLToPath } from "node:url";
import js from "@eslint/js";
import { FlatCompat } from "@eslint/eslintrc";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const compat = new FlatCompat({
    baseDirectory: __dirname,
    recommendedConfig: js.configs.recommended,
    allConfig: js.configs.all
});
const gitignorePath = path.resolve(__dirname, ".gitignore");


export default [
    includeIgnoreFile(gitignorePath),
    { ignores: ["docs/**"] },
    ...compat.extends(
    "eslint:recommended",
    "plugin:@typescript-eslint/recommended",
    "plugin:prettier/recommended",
    "prettier",
), {
    plugins: {
        "@typescript-eslint": typescriptEslint,
        prettier,
    },
    languageOptions: {
        parser: tsParser,
    },

    rules: {
        "prettier/prettier": ["error", {
            endOfLine: "auto",
        }],

        "@typescript-eslint/no-explicit-any": "off",
        "@typescript-eslint/no-unused-vars": "off",
        "@typescript-eslint/no-inferrable-types": "off",
        "@typescript-eslint/explicit-module-boundary-types": "off",
        "@typescript-eslint/no-empty-function": "off",
        "@typescript-eslint/no-this-alias": "off",
    },
}, {
    // jsroot is big, and an import at the top of a file puts it on every page.
    files: ["packages/**/*.ts"],
    ignores: ["**/*.test.ts"],
    rules: {
        "no-restricted-imports": ["error", {
            patterns: [{
                regex: "^jsroot(?!/core$)",
                message: "jsroot is big, so load it with import() where you need it. Only 'jsroot/core' is small enough.",
            }],
        }],
    },
}];