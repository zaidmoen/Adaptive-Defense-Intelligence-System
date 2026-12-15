import random
import unittest
from research.puzzle_navigation import PuzzleRouter

class PuzzleRoutingTests(unittest.TestCase):
    def test_weighted_grid_equivalence(self):
        rng=random.Random(12)
        for _ in range(10):
            grid=[[rng.choice([0,1,1,2,4]) for _ in range(14)] for _ in range(14)]
            grid[0][0]=grid[-1][-1]=1
            router=PuzzleRouter(grid,[(0,0),(13,13)],capacity=3)
            for _ in range(12):
                a=(rng.randrange(14),rng.randrange(14))
                b=(rng.randrange(14),rng.randrange(14))
                _,expected,_=router.search(a,b,"dijkstra")
                path,cost,_=router.search(a,b,"indexed")
                self.assertEqual(cost,expected)
                if path:
                    self.assertEqual(path[-1],b)
                    self.assertEqual(sum(grid[y][x] for x,y in path),cost)
                    self.assertTrue(all(abs(p[0]-q[0])+abs(p[1]-q[1])==1 for p,q in zip((a,)+path,path)))
                self.assertLessEqual(len(router.cache),3)
    def test_repeat(self):
        router=PuzzleRouter([[1]*5 for _ in range(5)],[(0,0)])
        first=router.search((0,0),(4,4))
        repeat=router.search((0,0),(4,4))
        self.assertEqual(first[:2],repeat[:2])
        self.assertEqual(repeat[2],0)
