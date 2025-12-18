import * as Y from "yjs";

export function base64ToUint8Array(base64) {
  const binary = atob(base64);
  const len = binary.length;
  const bytes = new Uint8Array(len);

  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }

  return bytes;
}

export function getDecodedSnapshotAndPatches(snapshots, patches) {
  const decodedSnapshots = [];
  const decodedPatches = [];

  for (const snapshot of snapshots) {
    decodedSnapshots.push({
      timestamp: snapshot.timestamp,
      data: base64ToUint8Array(snapshot.data || ""),
    });
  }

  for (const patch of patches) {
    decodedPatches.push({
      timestamp: patch.timestamp,
      data: base64ToUint8Array(patch.data || ""),
    });
  }

  console.log("snapshots:", decodedSnapshots);
  console.log("patches:", decodedPatches);

  return { snapshots: decodedSnapshots, patches: decodedPatches };
}

export function reconstructDocumentStates(snapshots, patches) {
  const sortedSnapshots = [...snapshots].sort(
    (a, b) => a.timestamp - b.timestamp
  );

  const sortedPatches = [...patches].sort((a, b) => a.timestamp - b.timestamp);

  const results = [];

  for (const snapshot of sortedSnapshots) {
    const doc = new Y.Doc();
    Y.applyUpdate(doc, snapshot.data);

    const text = doc.getText("code");

    console.log(`text: ${text.toString()}`);

    results.push({
      timestamp: snapshot.timestamp,
      data: text.toString(),
    });

    for (const patch of sortedPatches) {
      if (patch.timestamp > snapshot.timestamp) {
        Y.applyUpdate(doc, patch.data);
        results.push({
          timestamp: patch.timestamp,
          data: text.toString(),
        });
        console.log(`text: ${text.toString()}`);
      }
    }
  }

  return results.reverse();
}

export function generateFiveCharId() {
  const chars =
    "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  let id = "";

  for (let i = 0; i < 5; i++) {
    id += chars.charAt(Math.floor(Math.random() * chars.length));
  }

  return id;
}
