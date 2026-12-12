const GARDEN_PATTERNS = {
    original: {
        title: "The Original Garden",
        startIcon: "🌿",
        endIcon: "🏡",
        startLabel: "Garden Gate",
        endLabel: "Secret Pavilion",
        isInsideShape: (r, c, rows, cols) => true
    },
    twisted: {
        title: "The Butterfly Meadow",
        startIcon: "🦋",
        endIcon: "🌸",
        startLabel: "Butterfly Wing",
        endLabel: "Nectar Blossom",
        isInsideShape: (r, c, rows, cols) => {
            const nr = (r / (rows - 1)) * 2 - 1;
            const nc = (c / (cols - 1)) * 2 - 1;
            const distFromCenterCol = Math.abs(nc);
            if (distFromCenterCol < 0.14) {
                return Math.abs(nr) <= 0.72;
            }
            const upperWing = nr <= 0.08 && nr >= -0.92 && distFromCenterCol <= 0.96;
            const lowerWing = nr > 0.08 && nr <= 0.88 && distFromCenterCol <= (0.85 - (nr - 0.1) * 0.45);
            return upperWing || lowerWing;
        }
    },
    chambers: {
        title: "The Enchanted Leaf",
        startIcon: "🌱",
        endIcon: "💧",
        startLabel: "Leaf Stem",
        endLabel: "Morning Dewdrop",
        isInsideShape: (r, c, rows, cols) => {
            const x = c / (cols - 1);
            const y = 1 - r / (rows - 1);
            if (x <= 0.18 && y <= 0.18) {
                return Math.abs(x - y) <= 0.08;
            }
            const along = (x + y) / 2;
            const perp = Math.abs(x - y);
            const maxWidth = 0.58 * Math.sin(Math.PI * Math.min(1, Math.max(0, (along - 0.1) / 0.88)));
            return along >= 0.12 && along <= 0.96 && perp <= maxWidth;
        }
    },
    crystal: {
        title: "The Crystal Passage",
        startIcon: "💎",
        endIcon: "✨",
        startLabel: "Crystal Core",
        endLabel: "Starlight Prism",
        isInsideShape: (r, c, rows, cols) => {
            const nr = Math.abs((r / (rows - 1)) * 2 - 1);
            const nc = Math.abs((c / (cols - 1)) * 2 - 1);
            return nr + nc <= 1.15;
        }
    },
    kingdom: {
        title: "The Forgotten Kingdom",
        startIcon: "🗝️",
        endIcon: "👑",
        startLabel: "Royal Key",
        endLabel: "Ancient Crown",
        isInsideShape: (r, c, rows, cols) => {
            const x = ((c / (cols - 1)) * 2 - 1) * 1.15;
            const y = (1 - (r / (rows - 1)) * 2) * 1.15 + 0.15;
            const eq = Math.pow(x * x + y * y - 0.75, 3) - x * x * Math.pow(y, 3);
            return eq <= 0.05;
        }
    }
};