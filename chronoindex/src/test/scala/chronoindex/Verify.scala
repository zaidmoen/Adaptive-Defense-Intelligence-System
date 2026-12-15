package chronoindex
object Verify {
  def main(args: Array[String]): Unit = {
    val rng=new scala.util.Random(17)
    for(seed <- 0 until 20; block <- Vector(1,2,4,8)) {
      val data=Vector.fill(128)(rng.nextInt(41)-20)
      val idx=new ChronoIndex(data,8,block)
      for(q <- Vector(data.take(8),data.takeRight(8),Vector.fill(8)(rng.nextInt(41)-20)); k <- Vector(1,5,121)) {
        val a=idx.linear(q,k);val b=idx.search(q,k)
        assert(a.hits==b.hits)
        assert(b.verified+b.pruned==a.verified)
      }
    }
    val ties=new ChronoIndex(Vector.fill(40)(7),8,2)
    assert(ties.search(Vector.fill(8)(7),5).hits.map(_.offset)==Vector(0,1,2,3,4))
    val extremes=new ChronoIndex(Vector.fill(256)(1000000),256,256)
    assert(extremes.search(Vector.fill(256)(-1000000),1).hits.head.distanceSquared==1024000000000000L)
    println("ChronoIndex exact retrieval verification passed")
  }
}
