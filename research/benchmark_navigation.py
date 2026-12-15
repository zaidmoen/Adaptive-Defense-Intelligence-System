"""Compare exact path cost and expanded nodes on a synthetic puzzle grid."""
import random
from research.puzzle_navigation import PuzzleRouter

def main():
    rng=random.Random(2026)
    grid=[[1+rng.randrange(3) if rng.random()>.17 else 0 for _ in range(60)] for _ in range(60)]
    grid[0]=[1]*60
    grid[-1]=[1]*60
    router=PuzzleRouter(grid,[(0,0),(59,0),(0,59),(59,59)],capacity=0)
    counts={m:0 for m in ("dijkstra","astar","indexed")}
    for _ in range(40):
        a=(rng.randrange(60),0)
        b=(rng.randrange(60),59)
        results={m:router.search(a,b,m) for m in counts}
        assert len({r[1] for r in results.values()})==1
        for m,r in results.items():counts[m]+=r[2]
    print(counts)
    print("Cold expanded-node count; landmark preprocessing excluded")
if __name__=="__main__":
    main()
