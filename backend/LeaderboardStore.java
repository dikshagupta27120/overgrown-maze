package backend;

import java.util.*;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

public class LeaderboardStore {
    static class Entry {
        String user, theme, algo;
        int visited, pathLength;

        Entry(String user, String theme, String algo, int visited, int pathLength) {
            this.user = user;
            this.theme = theme;
            this.algo = algo;
            this.visited = visited;
            this.pathLength = pathLength;
        }
    }

    private static final List<Entry> entries = new ArrayList<>(Arrays.asList(
        new Entry("Diksha", "The Butterfly Meadow", "A*", 18, 15),
        new Entry("Manpreet", "The Enchanted Leaf", "BFS", 29, 17)
    ));

    public static synchronized void addScoreFromJson(String json) {
        String user = extractString(json, "user", "Guest Explorer");
        String theme = extractString(json, "theme", "The Original Garden");
        String algo = extractString(json, "algo", "BFS");
        int visited = extractInt(json, "visited", 0);
        int pathLength = extractInt(json, "pathLength", 0);

        entries.add(new Entry(user, theme, algo, visited, pathLength));
        entries.sort(Comparator.comparingInt(e -> e.visited));
        if (entries.size() > 10) {
            entries.subList(10, entries.size()).clear();
        }
    }

    public static synchronized String getScoresJson() {
        StringBuilder sb = new StringBuilder("[");
        for (int i = 0; i < entries.size(); i++) {
            Entry e = entries.get(i);
            sb.append(String.format(
                "{\"user\":\"%s\",\"theme\":\"%s\",\"algo\":\"%s\",\"visited\":%d,\"pathLength\":%d}",
                escape(e.user), escape(e.theme), escape(e.algo), e.visited, e.pathLength
            ));
            if (i < entries.size() - 1) sb.append(",");
        }
        sb.append("]");
        return sb.toString();
    }

    private static String escape(String s) {
        return s.replace("\"", "'");
    }

    private static String extractString(String json, String key, String def) {
        Matcher m = Pattern.compile("\"" + key + "\"\\s*:\\s*\"([^\"]+)\"").matcher(json);
        return m.find() ? m.group(1) : def;
    }

    private static int extractInt(String json, String key, int def) {
        Matcher m = Pattern.compile("\"" + key + "\"\\s*:\\s*(\\d+)").matcher(json);
        return m.find() ? Integer.parseInt(m.group(1)) : def;
    }
}