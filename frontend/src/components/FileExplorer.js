import React, { useState, useCallback, useMemo } from "react";
import { ChevronRight, ChevronDown, File, Folder, FolderOpen } from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { getFileContent } from "@/lib/api";

function flattenTree(nodes, depth, expandedPaths) {
  var result = [];
  if (!nodes) return result;
  for (var i = 0; i < nodes.length; i++) {
    var node = nodes[i];
    result.push({ node: node, depth: depth });
    if (node.type === "directory" && expandedPaths[node.path] && node.children) {
      var children = flattenTree(node.children, depth + 1, expandedPaths);
      result = result.concat(children);
    }
  }
  return result;
}

export default function FileExplorer({ projectId, tree, source }) {
  const [selectedFile, setSelectedFile] = useState(null);
  const [fileContent, setFileContent] = useState(null);
  const [loading, setLoading] = useState(false);
  const [expandedPaths, setExpandedPaths] = useState({});

  const flatItems = useMemo(function() {
    return flattenTree(tree, 0, expandedPaths);
  }, [tree, expandedPaths]);

  const toggleExpand = useCallback(function(path) {
    setExpandedPaths(function(prev) {
      var next = Object.assign({}, prev);
      if (next[path]) {
        delete next[path];
      } else {
        next[path] = true;
      }
      return next;
    });
  }, []);

  const handleSelect = useCallback(async function(node) {
    setSelectedFile(node);
    setLoading(true);
    try {
      var res = await getFileContent(projectId, node.path, source);
      setFileContent(res.data);
    } catch (e) {
      setFileContent({ type: "error", content: "Failed to load file" });
    } finally {
      setLoading(false);
    }
  }, [projectId, source]);

  var contentView;
  if (!selectedFile) {
    contentView = (
      <div className="flex items-center justify-center h-full text-muted-foreground text-sm">
        Select a file to view its contents
      </div>
    );
  } else if (loading) {
    contentView = (
      <div className="flex items-center justify-center h-full text-muted-foreground text-sm">
        Loading...
      </div>
    );
  } else if (fileContent && fileContent.type === "binary") {
    contentView = (
      <div className="flex items-center justify-center h-full text-muted-foreground text-sm">
        Binary file - preview not available
      </div>
    );
  } else {
    contentView = (
      <div className="h-full flex flex-col">
        <div className="px-3 py-2 border-b border-border flex items-center gap-2">
          <File className="w-3.5 h-3.5 text-muted-foreground" />
          <span className="font-mono text-xs text-foreground">{selectedFile.path}</span>
          {fileContent && fileContent.size != null && (
            <span className="ml-auto text-[10px] text-muted-foreground">
              {(fileContent.size / 1024).toFixed(1)} KB
            </span>
          )}
        </div>
        <ScrollArea className="flex-1">
          <pre className="p-4 text-xs font-mono leading-relaxed text-foreground/90 whitespace-pre-wrap break-all">
            {fileContent ? fileContent.content : ""}
          </pre>
        </ScrollArea>
      </div>
    );
  }

  return (
    <div className="flex h-[600px] border border-border rounded-md overflow-hidden" data-testid="file-explorer">
      <div className="w-[280px] shrink-0 border-r border-border bg-[hsl(210,20%,97%)]">
        <div className="px-3 py-2 border-b border-border">
          <p className="text-xs font-mono text-muted-foreground uppercase tracking-wider">Explorer</p>
        </div>
        <ScrollArea className="h-[563px]">
          <div className="py-1">
            {flatItems.length === 0 ? (
              <p className="px-4 py-8 text-xs text-muted-foreground text-center">No files found</p>
            ) : (
              flatItems.map(function(item) {
                var node = item.node;
                var depth = item.depth;
                var isDir = node.type === "directory";
                var isSelected = selectedFile && selectedFile.path === node.path;
                var isExpanded = expandedPaths[node.path];
                var sizeLabel = !isDir && node.size != null
                  ? (node.size < 1024 ? node.size + "B" : (node.size / 1024).toFixed(1) + "K")
                  : null;

                return (
                  <button
                    key={node.path}
                    data-testid={"file-tree-" + node.name}
                    className={"file-tree-item flex items-center gap-1 w-full text-left px-2 py-1 text-sm rounded-sm " +
                      (isSelected ? "bg-[hsl(221,83%,53%/0.08)] text-[hsl(221,83%,53%)]" : "text-muted-foreground hover:text-foreground")}
                    style={{ paddingLeft: depth * 16 + 8 }}
                    onClick={function() {
                      if (isDir) toggleExpand(node.path);
                      else handleSelect(node);
                    }}
                  >
                    {isDir && isExpanded && <ChevronDown className="w-3.5 h-3.5 shrink-0" />}
                    {isDir && !isExpanded && <ChevronRight className="w-3.5 h-3.5 shrink-0" />}
                    {!isDir && <span className="w-3.5" />}
                    {isDir && isExpanded && <FolderOpen className="w-4 h-4 shrink-0 text-amber-500" />}
                    {isDir && !isExpanded && <Folder className="w-4 h-4 shrink-0 text-amber-500" />}
                    {!isDir && <File className="w-4 h-4 shrink-0 text-muted-foreground" />}
                    <span className="truncate font-mono text-xs">{node.name}</span>
                    {sizeLabel && <span className="ml-auto text-[10px] text-muted-foreground/60 shrink-0">{sizeLabel}</span>}
                  </button>
                );
              })
            )}
          </div>
        </ScrollArea>
      </div>
      <div className="flex-1 bg-background">
        {contentView}
      </div>
    </div>
  );
}
