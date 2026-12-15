"""Exact navigation experiments for synthetic, non-combat tile puzzles."""
import heapq
from collections import OrderedDict, deque
from math import inf


class PuzzleRouter:
    def __init__(self, grid, landmarks=(), capacity=32):
        self.grid = tuple(tuple(row) for row in grid)
        if not self.grid or not self.grid[0] or any(len(r) != len(self.grid[0]) for r in self.grid):
            raise ValueError("Expected rectangular grid")
        if any(type(v) is not int or v < 0 for row in self.grid for v in row):
            raise ValueError("Use zero for walls and positive integer entry costs")
        if capacity < 0:
            raise ValueError("Invalid capacity")
        self.capacity = capacity
        self.cache = OrderedDict()
        self.landmarks = tuple(self._distances(p) for p in landmarks if self.open(p))

    def open(self, p):
        x, y = p
        return 0 <= y < len(self.grid) and 0 <= x < len(self.grid[0]) and self.grid[y][x] > 0

    def neighbors(self, p):
        x, y = p
        for q in ((x+1,y),(x-1,y),(x,y+1),(x,y-1)):
            if self.open(q):
                yield q

    def _distances(self, source):
        # Unweighted undirected topology gives a lower bound for entry costs >= 1.
        d = {source: 0}
        queue = deque([source])
        while queue:
            p = queue.popleft()
            for q in self.neighbors(p):
                if q not in d:
                    d[q] = d[p] + 1
                    queue.append(q)
        return d

    def search(self, start, goal, mode="indexed"):
        if mode not in ("dijkstra", "astar", "indexed"):
            raise ValueError("Unknown mode")
        if not self.open(start) or not self.open(goal):
            return (), inf, 0
        key = (start, goal, mode)
        if mode == "indexed" and key in self.cache:
            self.cache.move_to_end(key)
            path, cost = self.cache[key]
            return path, cost, 0
        def h(p):
            if mode == "dijkstra":
                return 0
            m = abs(p[0]-goal[0])+abs(p[1]-goal[1])
            if mode == "indexed":
                m = max([m]+[abs(d[p]-d[goal]) for d in self.landmarks if p in d and goal in d])
            return m
        queue = [(h(start),0,start)]
        distances = {start:0}
        prev = {}
        expanded = 0
        while queue:
            _,g,p = heapq.heappop(queue)
            if g != distances[p]:
                continue
            expanded += 1
            if p == goal:
                path = []
                while p != start:
                    path.append(p)
                    p = prev[p]
                result = tuple(reversed(path)),g
                if mode == "indexed" and self.capacity:
                    self.cache[key] = result
                    if len(self.cache)>self.capacity:
                        self.cache.popitem(last=False)
                return (*result,expanded)
            for q in self.neighbors(p):
                candidate = g+self.grid[q[1]][q[0]]
                if candidate < distances.get(q,inf):
                    distances[q] = candidate
                    prev[q] = p
                    heapq.heappush(queue,(candidate+h(q),candidate,q))
        return (),inf,expanded
