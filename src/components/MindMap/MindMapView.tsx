// Mind Map View Component - Enhanced with better zoom and verse cards
import React, { useState, useMemo, useCallback, useRef, useEffect } from 'react';
import {
    View,
    StyleSheet,
    Dimensions,
    ScrollView,
    TouchableOpacity,
    Text,
    Platform,
    useWindowDimensions,
} from 'react-native';
import { GestureDetector, Gesture } from 'react-native-gesture-handler';
import Svg, { Line, G, Path } from 'react-native-svg';
import {
    LayoutNode,
    TreeNode,
    calculateTreeLayout,
    calculateBounds,
    flattenTree,
    getConnections,
    buildTreeFromRoot,
    buildHierarchicalTree,
} from './TreeLayout';
import { MindMapNode } from './MindMapNode';

import { theme } from '../../styles/theme';

interface MindMapViewProps {
    root: string;
    derivatives: string[];
    groupedVerses: Record<string, Array<{ verseKey: string; text: string; surahName: string }>>;
    hierarchyData?: Array<{ name: string; children: string[] }>;
    initialSearchTerm?: string;
    onNodePress?: (node: LayoutNode) => void;
}

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

// Zoom levels for smooth stepping
const ZOOM_LEVELS = [0.1, 0.15, 0.2, 0.3, 0.4, 0.5, 0.7, 0.85, 1, 1.2, 1.5, 1.8, 2, 2.5, 3, 4];

export const MindMapView: React.FC<MindMapViewProps> = ({
    root,
    derivatives,
    groupedVerses,
    hierarchyData,
    initialSearchTerm,
    onNodePress,
}) => {
    const [zoomIndex, setZoomIndex] = useState(8); // Start at 1x zoom (index 8)
    const [scale, setScale] = useState(ZOOM_LEVELS[8]); // Independent scale state
    const [panOffset, setPanOffset] = useState({ x: 0, y: 0 });
    const [selectedNode, setSelectedNode] = useState<string | null>(null);
    const [expandedIds, setExpandedIds] = useState<Set<string>>(() => {
        const initial = new Set<string>();
        if (initialSearchTerm) {
            // Find derivative that matches search term
            const index = derivatives.findIndex(d => d === initialSearchTerm);
            if (index !== -1) {
                initial.add(`dev-${index}`);
            }
        }
        return initial;
    });

    // Refs for gestures
    const startScale = useRef(1);
    const startPan = useRef({ x: 0, y: 0 });

    // Sync zoomIndex to scale when buttons are used
    useEffect(() => {
        setScale(ZOOM_LEVELS[zoomIndex]);
    }, [zoomIndex]);

    // Gestures
    const panGesture = Gesture.Pan()
        .onStart(() => {
            startPan.current = { ...panOffset };
        })
        .onUpdate((e) => {
            setPanOffset({
                x: startPan.current.x + e.translationX,
                y: startPan.current.y + e.translationY,
            });
        })
        .runOnJS(true);

    const pinchGesture = Gesture.Pinch()
        .onStart(() => {
            startScale.current = scale;
        })
        .onUpdate((e) => {
            // Calculate new scale
            const newScale = startScale.current * e.scale;
            // Clamp scale
            const clamped = Math.min(Math.max(newScale, ZOOM_LEVELS[0]), ZOOM_LEVELS[ZOOM_LEVELS.length - 1]);
            setScale(clamped);
        })
        .runOnJS(true);

    const composed = Gesture.Simultaneous(panGesture, pinchGesture);

    const scrollViewRef = useRef<ScrollView>(null);
    const horizontalScrollRef = useRef<ScrollView>(null);
    const containerRef = useRef<View>(null);

    // const scale = ZOOM_LEVELS[zoomIndex]; // Removed derived variable

    // Refs to track current state in event listeners without re-binding
    const zoomIndexRef = useRef(zoomIndex);
    const panOffsetRef = useRef(panOffset);

    // Update refs when state changes
    useEffect(() => {
        zoomIndexRef.current = zoomIndex;
    }, [zoomIndex]);

    useEffect(() => {
        panOffsetRef.current = panOffset;
    }, [panOffset]);

    // Mouse wheel zoom handler for web - NO Ctrl key needed, just scroll!
    useEffect(() => {
        if (Platform.OS !== 'web') return;

        const handleWheel = (e: WheelEvent) => {
            e.preventDefault();

            const currentZoomIndex = zoomIndexRef.current;
            const currentPan = panOffsetRef.current;
            let newZoomIndex = currentZoomIndex;

            // Determine direction
            if (e.deltaY < 0) {
                newZoomIndex = Math.min(currentZoomIndex + 1, ZOOM_LEVELS.length - 1);
            } else if (e.deltaY > 0) {
                newZoomIndex = Math.max(currentZoomIndex - 1, 0);
            }

            if (newZoomIndex !== currentZoomIndex) {
                const oldScale = ZOOM_LEVELS[currentZoomIndex];
                const newScale = ZOOM_LEVELS[newZoomIndex];
                const scaleRatio = newScale / oldScale;

                // Calculate mouse position relative to container (assuming full screen or known offset)
                // If containerRef is available, use gettingBoundingClientRect
                let mouseX = e.clientX;
                let mouseY = e.clientY;

                if (containerRef.current) {
                    // @ts-ignore - Web specific
                    const rect = containerRef.current.getBoundingClientRect();
                    mouseX = e.clientX - rect.left;
                    mouseY = e.clientY - rect.top;
                }

                // Calculate new pan offset to keep mouse pointer over same content point
                // Formula: newPan = mousePos - (mousePos - oldPan) * (newScale / oldScale)
                const newPanX = mouseX - (mouseX - currentPan.x) * scaleRatio;
                const newPanY = mouseY - (mouseY - currentPan.y) * scaleRatio;

                setZoomIndex(newZoomIndex);
                setPanOffset({ x: newPanX, y: newPanY });
            }
        };

        // Add wheel event listener to document for web
        // Using 'passive: false' to allow preventDefault()
        // Attaching to container would be better but document is safer for global capture
        const container = containerRef.current;
        const target = container ? (container as any) : document;

        // Actually document is better for catching all scrolls, but might conflict with page scroll.
        // Since this is a specialized screen, capturing on document is fine.
        document.addEventListener('wheel', handleWheel, { passive: false });

        return () => {
            document.removeEventListener('wheel', handleWheel);
        };
    }, []);

    // Pan offset state for drag-to-move functionality

    const [isDragging, setIsDragging] = useState(false);
    const dragStartRef = useRef({ x: 0, y: 0 });
    const panStartRef = useRef({ x: 0, y: 0 });

    // Mouse drag panning for web - click and drag to move the map
    useEffect(() => {
        if (Platform.OS !== 'web') return;

        const handleMouseDown = (e: MouseEvent) => {
            // Only pan with left click when not on interactive elements
            const target = e.target as HTMLElement;
            const isButton = target.closest('button') || target.closest('[role="button"]');
            const isNode = target.closest('[data-node]');

            if (e.button === 0 && !isButton && !isNode) {
                e.preventDefault();
                setIsDragging(true);
                dragStartRef.current = { x: e.clientX, y: e.clientY };
                panStartRef.current = { ...panOffset };
                document.body.style.cursor = 'grabbing';
            }
        };

        const handleMouseMove = (e: MouseEvent) => {
            if (!isDragging) return;

            e.preventDefault();
            const dx = e.clientX - dragStartRef.current.x;
            const dy = e.clientY - dragStartRef.current.y;

            setPanOffset({
                x: panStartRef.current.x + dx,
                y: panStartRef.current.y + dy
            });
        };

        const handleMouseUp = () => {
            if (isDragging) {
                setIsDragging(false);
                document.body.style.cursor = 'grab';
            }
        };

        // Set initial cursor
        document.body.style.cursor = 'grab';

        document.addEventListener('mousedown', handleMouseDown);
        document.addEventListener('mousemove', handleMouseMove);
        document.addEventListener('mouseup', handleMouseUp);
        document.addEventListener('mouseleave', handleMouseUp);

        return () => {
            document.removeEventListener('mousedown', handleMouseDown);
            document.removeEventListener('mousemove', handleMouseMove);
            document.removeEventListener('mouseup', handleMouseUp);
            document.removeEventListener('mouseleave', handleMouseUp);
            document.body.style.cursor = 'default';
        };
    }, [isDragging, panOffset]);

    // Build and layout the tree with MORE spacing for verse cards
    const { layoutRoot, bounds, nodes, connections } = useMemo(() => {
        // Build tree structure
        let treeRoot: TreeNode;

        if (hierarchyData) {
            treeRoot = buildHierarchicalTree(root, hierarchyData, groupedVerses, expandedIds);
        } else {
            treeRoot = buildTreeFromRoot(root, derivatives, groupedVerses, expandedIds);
        }

        // Calculate layout with larger spacing for cards
        const centerX = SCREEN_WIDTH * 1.5;
        const centerY = SCREEN_HEIGHT;

        const layoutRoot = calculateTreeLayout(treeRoot, {
            centerX,
            centerY,
            levelSpacing: 250, // More space between levels for cards
        });

        const bounds = calculateBounds(layoutRoot);
        // Add extra padding for verse cards
        bounds.minX -= 150;
        bounds.maxX += 150;
        bounds.minY -= 100;
        bounds.maxY += 100;
        bounds.width = bounds.maxX - bounds.minX;
        bounds.height = bounds.maxY - bounds.minY;

        const nodes = flattenTree(layoutRoot);
        const connections = getConnections(layoutRoot);

        return { layoutRoot, bounds, nodes, connections };
    }, [root, derivatives, groupedVerses, expandedIds, hierarchyData]);

    const handleNodePress = useCallback((node: LayoutNode) => {
        if (node.type === 'derivative') {
            const newExpanded = new Set(expandedIds);
            if (newExpanded.has(node.id)) {
                newExpanded.delete(node.id);
            } else {
                newExpanded.add(node.id);
            }
            setExpandedIds(newExpanded);
        }

        setSelectedNode(node.id);
        onNodePress?.(node);
    }, [onNodePress, expandedIds]);

    const handleZoomIn = () => {
        setZoomIndex(prev => Math.min(prev + 1, ZOOM_LEVELS.length - 1));
    };

    const handleZoomOut = () => {
        setZoomIndex(prev => Math.max(prev - 1, 0));
    };

    const handleReset = () => {
        setZoomIndex(4); // Reset to 1x
        setSelectedNode(null);
    };

    const handleFitToScreen = () => {
        // Calculate zoom to fit content
        const fitScaleX = SCREEN_WIDTH / bounds.width;
        const fitScaleY = SCREEN_HEIGHT / bounds.height;
        const fitScale = Math.min(fitScaleX, fitScaleY) * 0.8;

        // Find closest zoom level
        const closestIndex = ZOOM_LEVELS.reduce((prev, curr, idx) => {
            return Math.abs(curr - fitScale) < Math.abs(ZOOM_LEVELS[prev] - fitScale) ? idx : prev;
        }, 0);

        setZoomIndex(closestIndex);
    };

    const svgWidth = bounds.width * scale;
    const svgHeight = bounds.height * scale;
    const offsetX = -bounds.minX * scale;
    const offsetY = -bounds.minY * scale;

    // Separate verse nodes from other nodes
    const verseNodes = nodes.filter(n => n.type === 'verse');
    const otherNodes = nodes.filter(n => n.type !== 'verse');

    const { width: windowWidth } = useWindowDimensions();
    const showControls = Platform.OS === 'web' && windowWidth > 768;

    return (
        <GestureDetector gesture={composed}>
            <View
                ref={containerRef}
                style={[styles.container, { cursor: isDragging ? 'grabbing' : 'grab' } as any]}
                // @ts-ignore - data attribute for web
                data-mindmap-container="true"
            >
                {/* Pannable content wrapper */}
                <View
                    style={[
                        styles.mapContent,
                        {
                            transform: [
                                { translateX: panOffset.x },
                                { translateY: panOffset.y }
                            ]
                        }
                    ]}
                >
                    {/* Connection Lines */}
                    <Svg
                        width={Math.max(svgWidth, SCREEN_WIDTH)}
                        height={Math.max(svgHeight, SCREEN_HEIGHT)}
                        style={{ position: 'absolute', top: 0, left: 0 }}
                    >
                        <G transform={`translate(${offsetX}, ${offsetY}) scale(${scale})`}>
                            {connections.map((conn, index) => {
                                // Use curved bezier paths for better visuals
                                const midX = (conn.x1 + conn.x2) / 2;
                                const midY = (conn.y1 + conn.y2) / 2;
                                const controlX1 = conn.x1 + (midX - conn.x1) * 0.5;
                                const controlY1 = conn.y1;
                                const controlX2 = conn.x2 - (conn.x2 - midX) * 0.5;
                                const controlY2 = conn.y2;

                                return (
                                    <Path
                                        key={`conn-${index}`}
                                        d={`M ${conn.x1} ${conn.y1} C ${controlX1} ${controlY1}, ${controlX2} ${controlY2}, ${conn.x2} ${conn.y2}`}
                                        stroke={conn.type === 'derivative-verse' ? theme.colors.secondary : theme.colors.lineColor}
                                        strokeWidth={conn.type === 'derivative-verse' ? 1.5 / scale : 2 / scale}
                                        fill="none"
                                        strokeLinecap="round"
                                        opacity={0.6}
                                    />
                                );
                            })}
                        </G>
                    </Svg>

                    {/* Root and Derivative Nodes */}
                    <View
                        style={[
                            styles.nodesContainer,
                            {
                                transform: [
                                    { translateX: offsetX },
                                    { translateY: offsetY },
                                    { scale },
                                ],
                            },
                        ]}
                    >
                        {otherNodes.map(node => (
                            <MindMapNode
                                key={node.id}
                                node={node}
                                onPress={handleNodePress}
                                isSelected={selectedNode === node.id}
                                scale={1}
                            />
                        ))}
                    </View>

                    {/* Verse Cards */}
                    <View
                        style={[
                            styles.nodesContainer,
                            {
                                transform: [
                                    { translateX: offsetX },
                                    { translateY: offsetY },
                                    { scale },
                                ],
                            },
                        ]}
                    >
                        {verseNodes.map(node => (
                            <MindMapNode
                                key={node.id}
                                node={node}
                                onPress={handleNodePress}
                                isSelected={selectedNode === node.id}
                                scale={1}
                            />
                        ))}
                    </View>
                </View>

                {/* Zoom Controls - Web & Large Screens Only */}
                {showControls && (
                    <View style={styles.zoomControls}>
                        <Text style={styles.zoomLabel}>{Math.round(scale * 100)}%</Text>

                        <TouchableOpacity
                            style={[styles.zoomButton, zoomIndex >= ZOOM_LEVELS.length - 1 && styles.zoomButtonDisabled]}
                            onPress={handleZoomIn}
                            disabled={zoomIndex >= ZOOM_LEVELS.length - 1}
                        >
                            <Text style={styles.zoomButtonText}>+</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={[styles.zoomButton, zoomIndex <= 0 && styles.zoomButtonDisabled]}
                            onPress={handleZoomOut}
                            disabled={zoomIndex <= 0}
                        >
                            <Text style={styles.zoomButtonText}>−</Text>
                        </TouchableOpacity>

                        <TouchableOpacity style={styles.zoomButton} onPress={handleFitToScreen}>
                            <Text style={styles.zoomButtonText}>⊞</Text>
                        </TouchableOpacity>

                        <TouchableOpacity style={styles.zoomButton} onPress={handleReset}>
                            <Text style={styles.zoomButtonText}>⟲</Text>
                        </TouchableOpacity>
                    </View>
                )}

                {/* Legend - Web & Large Screens Only */}
                {showControls && (
                    <View style={styles.legend}>
                        <Text style={styles.legendTitle}>الدليل</Text>
                        <View style={styles.legendItem}>
                            <View style={[styles.legendDot, { backgroundColor: theme.colors.rootNode }]} />
                            <Text style={styles.legendText}>جذر (Root)</Text>
                        </View>
                        <View style={styles.legendItem}>
                            <View style={[styles.legendDot, { backgroundColor: theme.colors.derivativeNode }]} />
                            <Text style={styles.legendText}>مشتق (Derivative)</Text>
                        </View>
                        <View style={styles.legendItem}>
                            <View style={[styles.legendRect, { backgroundColor: theme.colors.surface, borderColor: theme.colors.secondary }]} />
                            <Text style={styles.legendText}>آية (Verse)</Text>
                        </View>
                    </View>
                )}

                {/* Instructions */}
                <View style={styles.instructions}>
                    <Text style={styles.instructionText}>
                        استخدم أزرار التكبير والتصغير • اسحب للتنقل • اضغط على الآيات لقراءتها كاملة
                    </Text>
                </View>
            </View>
        </GestureDetector>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: theme.colors.background,
        overflow: 'hidden', // Critical for preventing spillover
    },
    mapContent: {
        // This view behaves like the 'canvas'
        position: 'absolute',
        width: '100%',
        height: '100%',
        // We do *not* set overflow hidden here, because children need to be visible as we translate this view
    },
    nodesContainer: {
        position: 'absolute',
        top: 0,
        left: 0,
    },
    zoomControls: {
        position: 'absolute',
        right: 16,
        top: 100,
        alignItems: 'center',
        backgroundColor: theme.colors.surface,
        borderRadius: theme.borderRadius.lg,
        padding: 8,
        ...theme.shadows.medium,
    },
    zoomLabel: {
        fontSize: 12,
        fontWeight: 'bold',
        color: theme.colors.primary,
        marginBottom: 8,
    },
    zoomButton: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: theme.colors.primary,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 8,
    },
    zoomButtonDisabled: {
        backgroundColor: theme.colors.lineColor,
        opacity: 0.5,
    },
    zoomButtonText: {
        fontSize: 20,
        color: theme.colors.textOnPrimary,
        fontWeight: 'bold',
    },
    legend: {
        position: 'absolute',
        left: 16,
        top: 100,
        backgroundColor: theme.colors.surface,
        borderRadius: theme.borderRadius.md,
        padding: 12,
        ...theme.shadows.small,
    },
    legendTitle: {
        fontSize: 14,
        fontWeight: 'bold',
        color: theme.colors.primary,
        marginBottom: 8,
        textAlign: 'right',
        writingDirection: 'rtl',
    },
    legendItem: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 6,
    },
    legendDot: {
        width: 16,
        height: 16,
        borderRadius: 8,
        marginRight: 8,
    },
    legendRect: {
        width: 20,
        height: 14,
        borderRadius: 3,
        borderWidth: 2,
        marginRight: 6,
    },
    legendText: {
        fontSize: 11,
        color: theme.colors.textSecondary,
    },
    instructions: {
        position: 'absolute',
        bottom: 20,
        left: 16,
        right: 16,
        backgroundColor: 'rgba(255, 255, 255, 0.95)',
        borderRadius: theme.borderRadius.md,
        padding: 12,
        ...theme.shadows.small,
    },
    instructionText: {
        fontSize: 12,
        color: theme.colors.textSecondary,
        textAlign: 'center',
        writingDirection: 'rtl',
    },
});

export default MindMapView;
