package backend;

import java.util.*;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

public class MazeSolver {

    static class Node {
        int r, c, g, f;
        Node(int r, int c, int g, int f) {
            this.r = r;
            this.c = c;
            this.g = g;
            this.f = f;
        }
    }

    public static String solveFromJson(String json) {
        long startTime = System.nanoTime();

        String algo = extractString(json, "algo", "BFS");
        int rows = extractInt(json, "rows", 15);
        int cols = extractInt(json, "cols", 15);
        int sr = extractInt(json, "startR", 1);
        int sc = extractInt(json, "startC", 1);
        int er = extractInt(json, "endR", rows - 2);
        int ec = extractInt(json, "endC", cols - 2);
        int[][] grid = extractGrid(json, rows, cols);

        List<int[]> visitedOrder = new ArrayList<>();
        List<int[]> finalPath = new ArrayList<>();
        boolean found = false;

        if ("BFS".equalsIgnoreCase(algo)) {
            found = runBFS(grid, rows, cols, sr, sc, er, ec, visitedOrder, finalPath);
        } else if ("DFS".equalsIgnoreCase(algo)) {
            found = runDFS(grid, rows, cols, sr, sc, er, ec, visitedOrder, finalPath);
        } else {
            found = runAStar(grid, rows, cols, sr, sc, er, ec, visitedOrder, finalPath);
        }

        double elapsedMs = (System.nanoTime() - startTime) / 1_000_000.0;

        return String.format(
            Locale.US,
            "{\"found\":%b,\"algo\":\"%s\",\"visitedCount\":%d,\"pathLength\":%d,\"timeMs\":%.3f,\"visited\":%s,\"path\":%s}",
            found,
            algo,
            visitedOrder.size(),
            finalPath.size(),
            elapsedMs,
            coordsToJson(visitedOrder),
            coordsToJson(finalPath)
        );
    }

    private static boolean runBFS(int[][] grid, int rows, int cols, int sr, int sc, int er, int ec,
                                  List<int[]> visitedOrder, List<int[]> finalPath) {
        Queue<int[]> queue = new LinkedList<>();
        boolean[][] visited = new boolean[rows][cols];
        int[][][] parent = new int[rows][cols][2];
        for (int[][] row : parent) for (int[] cell : row) Arrays.fill(cell, -1);

        queue.add(new int[]{sr, sc});
        visited[sr][sc] = true;

        int[][] dirs = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};
        while (!queue.isEmpty()) {
            int[] curr = queue.poll();
            visitedOrder.add(curr);

            if (curr[0] == er && curr[1] == ec) {
                reconstruct(parent, er, ec, finalPath);
                return true;
            }

            for (int[] d : dirs) {
                int nr = curr[0] + d[0], nc = curr[1] + d[1];
                if (isValid(grid, rows, cols, nr, nc) && !visited[nr][nc]) {
                    visited[nr][nc] = true;
                    parent[nr][nc] = new int[]{curr[0], curr[1]};
                    queue.add(new int[]{nr, nc});
                }
            }
        }
        return false;
    }

    private static boolean runDFS(int[][] grid, int rows, int cols, int sr, int sc, int er, int ec,
                                  List<int[]> visitedOrder, List<int[]> finalPath) {
        Stack<int[]> stack = new Stack<>();
        boolean[][] visited = new boolean[rows][cols];
        int[][][] parent = new int[rows][cols][2];
        for (int[][] row : parent) for (int[] cell : row) Arrays.fill(cell, -1);

        stack.push(new int[]{sr, sc});
        int[][] dirs = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};

        while (!stack.isEmpty()) {
            int[] curr = stack.pop();
            int r = curr[0], c = curr[1];
            if (visited[r][c]) continue;
            visited[r][c] = true;
            visitedOrder.add(curr);

            if (r == er && c == ec) {
                reconstruct(parent, er, ec, finalPath);
                return true;
            }

            for (int[] d : dirs) {
                int nr = r + d[0], nc = c + d[1];
                if (isValid(grid, rows, cols, nr, nc) && !visited[nr][nc]) {
                    parent[nr][nc] = new int[]{r, c};
                    stack.push(new int[]{nr, nc});
                }
            }
        }
        return false;
    }

    private static boolean runAStar(int[][] grid, int rows, int cols, int sr, int sc, int er, int ec,
                                    List<int[]> visitedOrder, List<int[]> finalPath) {
        PriorityQueue<Node> open = new PriorityQueue<>(Comparator.comparingInt(a -> a.f));
        boolean[][] visited = new boolean[rows][cols];
        int[][] gScore = new int[rows][cols];
        for (int[] row : gScore) Arrays.fill(row, Integer.MAX_VALUE);

        int[][][] parent = new int[rows][cols][2];
        for (int[][] row : parent) for (int[] cell : row) Arrays.fill(cell, -1);

        gScore[sr][sc] = 0;
        open.add(new Node(sr, sc, 0, Math.abs(sr - er) + Math.abs(sc - ec)));

        int[][] dirs = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};
        while (!open.isEmpty()) {
            Node curr = open.poll();
            if (visited[curr.r][curr.c]) continue;
            visited[curr.r][curr.c] = true;
            visitedOrder.add(new int[]{curr.r, curr.c});

            if (curr.r == er && curr.c == ec) {
                reconstruct(parent, er, ec, finalPath);
                return true;
            }

            for (int[] d : dirs) {
                int nr = curr.r + d[0], nc = curr.c + d[1];
                if (isValid(grid, rows, cols, nr, nc)) {
                    int tentativeG = curr.g + 1;
                    if (tentativeG < gScore[nr][nc]) {
                        gScore[nr][nc] = tentativeG;
                        parent[nr][nc] = new int[]{curr.r, curr.c};
                        int h = Math.abs(nr - er) + Math.abs(nc - ec);
                        open.add(new Node(nr, nc, tentativeG, tentativeG + h));
                    }
                }
            }
        }
        return false;
    }

    private static boolean isValid(int[][] grid, int rows, int cols, int r, int c) {
        return r >= 0 && r < rows && c >= 0 && c < cols && grid[r][c] == 0;
    }

    private static void reconstruct(int[][][] parent, int er, int ec, List<int[]> finalPath) {
        int r = er, c = ec;
        while (r != -1 && c != -1) {
            finalPath.add(0, new int[]{r, c});
            int pr = parent[r][c][0];
            int pc = parent[r][c][1];
            r = pr;
            c = pc;
        }
    }

    private static String coordsToJson(List<int[]> list) {
        StringBuilder sb = new StringBuilder("[");
        for (int i = 0; i < list.size(); i++) {
            int[] p = list.get(i);
            sb.append("{\"r\":").append(p[0]).append(",\"c\":").append(p[1]).append("}");
            if (i < list.size() - 1) sb.append(",");
        }
        sb.append("]");
        return sb.toString();
    }

    private static String extractString(String json, String key, String def) {
        Matcher m = Pattern.compile("\"" + key + "\"\\s*:\\s*\"([^\"]+)\"").matcher(json);
        return m.find() ? m.group(1) : def;
    }

    private static int extractInt(String json, String key, int def) {
        Matcher m = Pattern.compile("\"" + key + "\"\\s*:\\s*(-?\\d+)").matcher(json);
        return m.find() ? Integer.parseInt(m.group(1)) : def;
    }

    private static int[][] extractGrid(String json, int rows, int cols) {
        int[][] grid = new int[rows][cols];
        Matcher m = Pattern.compile("\"grid\"\\s*:\\s*\\[\\[(.*?)\\]\\]").matcher(json.replaceAll("\\s+", ""));
        if (m.find()) {
            String[] rowStrs = m.group(1).split("\\],\\[");
            for (int r = 0; r < Math.min(rows, rowStrs.length); r++) {
                String[] vals = rowStrs[r].split(",");
                for (int c = 0; c < Math.min(cols, vals.length); c++) {
                    grid[r][c] = Integer.parseInt(vals[c]);
                }
            }
        }
        return grid;
    }
}