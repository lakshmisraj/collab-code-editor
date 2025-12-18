import * as Y from "yjs";
import { getDecodedSnapshotAndPatches } from "./VersioningHelpers";

const API_GATEWAY_URL =
  "https://ij4gxmncmf.execute-api.us-east-1.amazonaws.com/dev";

export async function getHistory(userId, projectId) {
  const url = `${API_GATEWAY_URL}/patches?userId=${userId}&projectId=${projectId}`;

  console.log("\n--- Retrieving Patches ---");

  try {
    const response = await fetch(url);

    if (response.status === 404) {
      console.log("404: No snapshot found. Starting from empty document.");
      return { snapshots: null, patches: null };
    }

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(
        `Failed to retrieve snapshot: ${response.status} - ${errorText}`
      );
    }

    const result = await response.json();
    console.log(`result: ${JSON.stringify(result, null, 2)}`);

    const { snapshots, patches } = getDecodedSnapshotAndPatches(
      result.snapshots,
      result.patches
    );

    console.log("1snapshots:", snapshots);
    console.log("1patches:", patches);

    return { snapshots, patches };
  } catch (error) {
    console.error("RETRIEVAL ERROR:", error.message);
    return { snapshots: null, patches: null };
  }
}
