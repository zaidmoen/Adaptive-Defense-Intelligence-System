package chronoindex

// Fixed-window exact ranked retrieval over bounded integer time series.
// Fingerprint boxes provide a lower bound via Cauchy-Schwarz.
final case class Hit(offset: Int, distanceSquared: Long)
final case class SearchResult(hits: Vector[Hit], verified: Int, pruned: Int)
final class ChronoIndex(input: Vector[Int], val window: Int, val block: Int) {
  require(window >= 2 && window <= 256 && block >= 1 && window % block == 0)
  require(input.size >= window && input.forall(x => x >= -1000000 && x <= 1000000))
  private val dimensions = window / block
  private val n = input.size - window + 1
  private def fingerprint(xs: IndexedSeq[Int], offset: Int): Vector[Long] =
    Vector.tabulate(dimensions)(b => (0 until block).foldLeft(0L)((sum,j) => sum + xs(offset+b*block+j)))
  private val fingerprints = Vector.tabulate(n)(i => fingerprint(input,i))
  private final case class Node(lo: Vector[Long], hi: Vector[Long], size: Int,
                                indices: Vector[Int], children: Vector[Node])
  private def build(ids: Vector[Int]): Node = {
    val lo = Vector.tabulate(dimensions)(d => ids.iterator.map(i => fingerprints(i)(d)).min)
    val hi = Vector.tabulate(dimensions)(d => ids.iterator.map(i => fingerprints(i)(d)).max)
    if(ids.size <= 16) Node(lo,hi,ids.size,ids,Vector.empty)
    else {
      val axis = (0 until dimensions).maxBy(d => hi(d)-lo(d))
      val sorted = ids.sortBy(i => (fingerprints(i)(axis),i))
      val (a,b) = sorted.splitAt(sorted.size/2)
      Node(lo,hi,ids.size,Vector.empty,Vector(build(a),build(b)))
    }
  }
  private val root = build((0 until n).toVector)
  private def bound(q: Vector[Long], lo: Vector[Long], hi: Vector[Long]): Long =
    (0 until dimensions).foldLeft(0L){ (sum,d) =>
      val gap = if(q(d)<lo(d)) lo(d)-q(d) else if(q(d)>hi(d)) q(d)-hi(d) else 0L
      sum + gap*gap/block
    }
  private def exact(q: Vector[Int], i: Int): Long =
    (0 until window).foldLeft(0L){(s,j) => val d=q(j).toLong-input(i+j); s+d*d}
  private def check(q: Vector[Int], k: Int): Unit =
    require(q.size==window && q.forall(x=>x >= -1000000 && x <= 1000000) && k>=1 && k<=n)
  private val ranking = Ordering.by[Hit,(Long,Int)](h => (h.distanceSquared,h.offset))
  def linear(q: Vector[Int], k: Int): SearchResult = {
    check(q,k)
    SearchResult(Vector.tabulate(n)(i=>Hit(i,exact(q,i))).sorted(ranking).take(k),n,0)
  }
  def search(q: Vector[Int], k: Int): SearchResult = {
    check(q,k)
    val f = fingerprint(q,0)
    val queue = scala.collection.mutable.PriorityQueue.empty[(Long,Node)](Ordering.by[(Long,Node),Long](_._1).reverse)
    val best = scala.collection.mutable.PriorityQueue.empty[Hit](ranking)
    var verified=0; var pruned=0
    queue.enqueue((bound(f,root.lo,root.hi),root))
    def threshold: Long = if(best.size<k) Long.MaxValue else best.head.distanceSquared
    while(queue.nonEmpty) {
      val (lower,node)=queue.dequeue()
      // Strict inequality retains all distance ties for stable offset ranking.
      if(lower>threshold) pruned+=node.size
      else if(node.children.nonEmpty) node.children.foreach(c=>queue.enqueue((bound(f,c.lo,c.hi),c)))
      else node.indices.foreach{i =>
        val sig=fingerprints(i)
        if(bound(f,sig,sig)>threshold) pruned+=1
        else {
          verified+=1
          val hit=Hit(i,exact(q,i))
          if(best.size<k) best.enqueue(hit)
          else if(ranking.lt(hit,best.head)){best.dequeue();best.enqueue(hit)}
        }
      }
    }
    SearchResult(best.dequeueAll.reverse.toVector,verified,pruned)
  }
}
