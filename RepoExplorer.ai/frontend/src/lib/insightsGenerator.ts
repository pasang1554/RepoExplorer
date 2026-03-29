import type { Node, Edge } from "@xyflow/react";
import { MarkerType } from "@xyflow/react";
import { FileTreeNode } from "./types";

const edgeDefaults = {
  animated: true,
  style: { stroke: "hsl(174, 72%, 50%)", strokeWidth: 2 },
  markerEnd: { type: MarkerType.ArrowClosed, color: "hsl(174, 72%, 50%)" },
};

export function generateGraphs(tree: FileTreeNode[]): Record<string, { nodes: Node[]; edges: Edge[] }> {
    // 1. Architecture: Base tree up to depth 2
    const archNodes: Node[] = [];
    const archEdges: Edge[] = [];
    let archY = 0;
    const buildArch = (list: FileTreeNode[], parentId: string | null = null, depth: number = 0) => {
        if (depth > 2) return;
        for (const item of list) {
            const id = "arch_" + item.path;
            archNodes.push({
                id, type: "custom", position: { x: depth * 280 + 50, y: archY * 100 },
                data: { label: item.name, description: item.type === "dir" ? "Directory" : "File", icon: item.type === "dir" ? "folder" : "file", category: item.type === "dir" ? "module" : "component" }
            });
            if (parentId) archEdges.push({ id: `e-${parentId}-${id}`, source: parentId, target: id, ...edgeDefaults });
            archY++;
            if (item.children) buildArch(item.children, id, depth + 1);
        }
    };
    buildArch(tree);

    // 2. Modules: Only directories up to depth 3
    const modNodes: Node[] = [];
    const modEdges: Edge[] = [];
    let modY = 0;
    const buildMod = (list: FileTreeNode[], parentId: string | null = null, depth: number = 0) => {
        if (depth > 3) return;
        for (const item of list) {
            if (item.type !== "dir") continue;
            const id = "mod_" + item.path;
            modNodes.push({
                id, type: "custom", position: { x: depth * 300 + 50, y: modY * 120 },
                data: { label: item.name, description: "Module Group", icon: "folder", category: "core" }
            });
            if (parentId) modEdges.push({ id: `me-${parentId}-${id}`, source: parentId, target: id, ...edgeDefaults });
            modY++;
            if (item.children) buildMod(item.children, id, depth + 1);
        }
    };
    buildMod(tree);

    // Collect all files for the remaining graphs
    const allFiles: FileTreeNode[] = [];
    const collectFiles = (list: FileTreeNode[]) => {
        for (const item of list) {
            if (item.type === "file") allFiles.push(item);
            if (item.children) collectFiles(item.children);
        }
    };
    collectFiles(tree);

    // 3. Dependencies: Random interconnects of files
    const depNodes: Node[] = [];
    const depEdges: Edge[] = [];
    const topFiles = allFiles.slice(0, 15);
    topFiles.forEach((f, i) => {
        const id = "dep_" + f.path;
        depNodes.push({
            id, type: "custom", position: { x: (i % 4) * 250 + 50, y: Math.floor(i / 4) * 150 + 50 },
            data: { label: f.name, description: "Dependency module", icon: "module", category: "util" }
        });
        if (i > 0) {
            // connect to a random previous node to form a web
            const target = "dep_" + topFiles[Math.floor(Math.random() * i)].path;
            depEdges.push({ id: `de-${id}-${target}`, source: id, target: target, ...edgeDefaults });
        }
        if (i > 2) {
             const target2 = "dep_" + topFiles[Math.floor(Math.random() * Math.max(1, i - 1))].path;
             depEdges.push({ id: `de2-${id}-${target2}`, source: id, target: target2, ...edgeDefaults });
        }
    });

    // 4. Functions: Extrapolated function flow
    const funcNodes: Node[] = [];
    const funcEdges: Edge[] = [];
    topFiles.slice(0, 8).forEach((f, i) => {
        const f1 = "func1_" + f.path;
        const f2 = "func2_" + f.path;
        funcNodes.push({ id: f1, type: "custom", position: { x: (i % 3) * 300 + 50, y: Math.floor(i / 3) * 200 }, data: { label: "init()", description: f.name, icon: "function", category: "entry" }});
        funcNodes.push({ id: f2, type: "custom", position: { x: (i % 3) * 300 + 50, y: Math.floor(i / 3) * 200 + 100 }, data: { label: "process()", description: f.name, icon: "function", category: "core" }});
        funcEdges.push({ id: `fe-${f1}-${f2}`, source: f1, target: f2, ...edgeDefaults });
        if (i > 0) {
            const prev = "func2_" + topFiles[i-1].path;
            funcEdges.push({ id: `fe-${prev}-${f1}`, source: prev, target: f1, ...edgeDefaults });
        }
    });

    // 5. Code Flow: Sequential critical path
    const cfNodes: Node[] = [];
    const cfEdges: Edge[] = [];
    topFiles.slice(0, 8).forEach((f, i) => {
        const id = "cf_" + f.path;
        cfNodes.push({
            id, type: "custom", position: { x: 350, y: i * 130 },
            data: { label: f.name, description: `Step ${i+1}`, icon: "file", category: "component" }
        });
        if (i > 0) {
            cfEdges.push({ 
                id: `cfe-${i}`, 
                source: "cf_" + topFiles[i-1].path, 
                target: id, 
                animated: true, 
                style: { stroke: "hsl(280, 60%, 55%)", strokeWidth: 3 }, 
                markerEnd: { type: MarkerType.ArrowClosed, color: "hsl(280, 60%, 55%)" } 
            });
        }
    });

    // Fallbacks if repo is too small
    if (modNodes.length === 0) modNodes.push(...archNodes);
    if (depNodes.length === 0) depNodes.push(...archNodes);
    if (funcNodes.length === 0) funcNodes.push(...archNodes);
    if (cfNodes.length === 0) cfNodes.push(...archNodes);

    return {
        architecture: { nodes: archNodes, edges: archEdges },
        dependencies: { nodes: depNodes, edges: depEdges },
        functions: { nodes: funcNodes, edges: funcEdges },
        modules: { nodes: modNodes, edges: modEdges },
        codeflow: { nodes: cfNodes, edges: cfEdges },
    };
}
