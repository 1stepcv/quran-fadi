// Tree Layout Algorithm for Mind Map
// Calculates positions for nodes in a Vertical Tree Layout to prevent overlap

export interface TreeNode {
    id: string;
    label: string;
    arabicLabel?: string;
    type: 'root' | 'derivative' | 'verse';
    children: TreeNode[];
    data?: {
        verseKey?: string;
        verseText?: string;
        surahName?: string;
        count?: number;
    };
}

export interface LayoutNode {
    id: string;
    label: string;
    arabicLabel?: string;
    type: 'root' | 'derivative' | 'verse';
    x: number;
    y: number;
    width: number; // Subtree width
    angle: number; // Unused but kept for interface compat
    depth: number;
    children: LayoutNode[];
    data?: {
        verseKey?: string;
        verseText?: string;
        surahName?: string;
        count?: number;
    };
}

export interface LayoutConfig {
    centerX: number;
    centerY: number;
    levelSpacing: number; // Y-spacing
    nodeSpacing: number;  // X-spacing between siblings
}

const DEFAULT_CONFIG: LayoutConfig = {
    centerX: 0,
    centerY: 0,
    levelSpacing: 200,
    nodeSpacing: 40,
};

const NODE_SIZES = {
    root: 100,
    derivative: 80,
    verse: 220 // Width of verse card + gap (card is ~200?)
};

/**
 * Calculate Non-Overlapping Tree Layout
 */
export function calculateTreeLayout(
    root: TreeNode,
    config: Partial<LayoutConfig> = {}
): LayoutNode {
    const cfg = { ...DEFAULT_CONFIG, ...config };

    // 1. Convert to LayoutNode and Calculate Subtree Widths
    const measuredRoot = measureNode(root, cfg);

    // 2. Assign Positions (X, Y)
    // Start layout with Root centered at (0,0) or (centerX, centerY)
    // Actually, we want the whole tree centered.
    // Let's set Root at (0, 0) initially, then shift if needed.

    // Position Root
    measuredRoot.x = cfg.centerX;
    measuredRoot.y = cfg.centerY;

    // Position Children recursively
    layoutChildren(measuredRoot, cfg);

    return measuredRoot;
}

function measureNode(node: TreeNode, config: LayoutConfig, depth: number = 0): LayoutNode {
    const children = node.children.map(child => measureNode(child, config, depth + 1));

    // Calculate Subtree Width
    let subtreeWidth = 0;

    if (children.length === 0) {
        // Leaf node width
        subtreeWidth = NODE_SIZES[node.type] || 60;
    } else {
        // Sum of children widths + spacing
        const childrenWidth = children.reduce((sum, child) => sum + child.width, 0);
        const spacing = (children.length - 1) * config.nodeSpacing;
        subtreeWidth = Math.max(NODE_SIZES[node.type] || 60, childrenWidth + spacing);
    }

    return {
        ...node,
        x: 0,
        y: 0,
        width: subtreeWidth,
        angle: 0,
        depth,
        children
    };
}

function layoutChildren(node: LayoutNode, config: LayoutConfig) {
    if (node.children.length === 0) return;

    const totalChildrenWidth = node.children.reduce((sum, c) => sum + c.width, 0) +
        (node.children.length - 1) * config.nodeSpacing;

    let currentX = node.x - (totalChildrenWidth / 2); // Start Left
    const childY = node.y + config.levelSpacing;

    node.children.forEach(child => {
        // Center child within its allocated subtree width
        child.x = currentX + (child.width / 2);
        child.y = childY;

        // Recurse
        layoutChildren(child, config);

        // Move cursor
        currentX += child.width + config.nodeSpacing;
    });
}

/**
 * Calculate bounds of the layout
 */
export function calculateBounds(root: LayoutNode): {
    minX: number;
    maxX: number;
    minY: number;
    maxY: number;
    width: number;
    height: number;
} {
    let minX = root.x;
    let maxX = root.x;
    let minY = root.y;
    let maxY = root.y;

    function traverse(node: LayoutNode) {
        minX = Math.min(minX, node.x - (NODE_SIZES[node.type] || 50) / 2);
        maxX = Math.max(maxX, node.x + (NODE_SIZES[node.type] || 50) / 2);
        minY = Math.min(minY, node.y);
        maxY = Math.max(maxY, node.y);

        node.children.forEach(traverse);
    }

    traverse(root);

    const padding = 100;
    return {
        minX: minX - padding,
        maxX: maxX + padding,
        minY: minY - padding,
        maxY: maxY + padding,
        width: maxX - minX + 2 * padding,
        height: maxY - minY + 2 * padding,
    };
}

/**
 * Build tree data from root search results
 */
export function buildTreeFromRoot(
    root: string,
    derivatives: string[],
    groupedVerses: Record<string, Array<{ verseKey: string; text: string; surahName: string }>>,
    expandedIds?: Set<string>
): TreeNode {
    // Level 0: Root Node
    const rootNode: TreeNode = {
        id: 'root',
        label: root,
        type: 'root',
        children: [],
    };

    // Level 1: Derivatives
    derivatives.forEach((dev, index) => {
        const verses = groupedVerses[dev] || [];
        if (verses.length === 0) return;

        const devId = `dev-${index}`;
        const isExpanded = expandedIds ? expandedIds.has(devId) : true; // Default to all expanded if no set provided

        const devNode: TreeNode = {
            id: devId,
            label: dev,
            type: 'derivative',
            children: [],
            data: { count: verses.length },
        };

        // Level 2: Verses (Only if expanded)
        if (isExpanded) {
            verses.forEach((verse, vIndex) => {
                devNode.children.push({
                    id: `dev-${index}-verse-${vIndex}`,
                    label: verse.verseKey,
                    type: 'verse',
                    children: [],
                    data: {
                        verseKey: verse.verseKey,
                        verseText: verse.text,
                        surahName: verse.surahName,
                    },
                });
            });
        }

        rootNode.children.push(devNode);
    });

    return rootNode;
}

/**
 * Build hierarchical tree from structured data
 */
export function buildHierarchicalTree(
    rootLabel: string,
    hierarchy: Array<{ name: string; children: string[] }>,
    groupedVerses: Record<string, Array<{ verseKey: string; text: string; surahName: string }>>,
    expandedIds?: Set<string>
): TreeNode {
    const rootNode: TreeNode = {
        id: 'root',
        label: rootLabel,
        type: 'root',
        children: [],
    };

    hierarchy.forEach((category, catIndex) => {
        const catId = `cat-${catIndex}`;
        const isCatExpanded = expandedIds ? expandedIds.has(catId) : false; // Categories collapsed by default? Or maybe expanded?
        // Let's default categories to COLLAPSED to show the 12 main names clearly.
        // User said: "make a tree of this ... then show the rest".

        const catNode: TreeNode = {
            id: catId,
            label: category.name,
            type: 'derivative', // Visually similar to derivative
            children: [],
            data: { count: category.children.length },
        };

        // If category is expanded, show sub-names
        if (isCatExpanded) {
            category.children.forEach((subName, subIndex) => {
                const subId = `cat-${catIndex}-sub-${subIndex}`;
                const isSubExpanded = expandedIds ? expandedIds.has(subId) : false;
                const verses = groupedVerses[subName] || [];

                const subNode: TreeNode = {
                    id: subId,
                    label: subName,
                    type: 'derivative',
                    children: [],
                    data: { count: verses.length },
                };

                // If sub-name is expanded, show verses
                if (isSubExpanded && verses.length > 0) {
                    verses.forEach((verse, vIndex) => {
                        subNode.children.push({
                            id: `cat-${catIndex}-sub-${subIndex}-verse-${vIndex}`,
                            label: verse.verseKey,
                            type: 'verse',
                            children: [],
                            data: {
                                verseKey: verse.verseKey,
                                verseText: verse.text,
                                surahName: verse.surahName,
                            },
                        });
                    });
                }

                catNode.children.push(subNode);
            });
        }

        rootNode.children.push(catNode);
    });

    return rootNode;
}

/**
 * Flatten tree to array of nodes (for rendering)
 */
export function flattenTree(root: LayoutNode): LayoutNode[] {
    const nodes: LayoutNode[] = [];
    function traverse(node: LayoutNode) {
        nodes.push(node);
        node.children.forEach(traverse);
    }
    traverse(root);
    return nodes;
}

/**
 * Get all connections (lines) between nodes
 */
export function getConnections(root: LayoutNode): Array<{
    x1: number;
    y1: number;
    x2: number;
    y2: number;
    sourceId: string;
    targetId: string;
    type: 'root-derivative' | 'derivative-verse';
}> {
    const connections: Array<{
        x1: number;
        y1: number;
        x2: number;
        y2: number;
        sourceId: string;
        targetId: string;
        type: 'root-derivative' | 'derivative-verse';
    }> = [];

    function traverse(node: LayoutNode) {
        node.children.forEach(child => {
            connections.push({
                x1: node.x,
                y1: node.y,
                x2: child.x,
                y2: child.y,
                sourceId: node.id,
                targetId: child.id,
                type: node.type === 'root' ? 'root-derivative' : 'derivative-verse',
            });
            traverse(child);
        });
    }

    traverse(root);
    return connections;
}
