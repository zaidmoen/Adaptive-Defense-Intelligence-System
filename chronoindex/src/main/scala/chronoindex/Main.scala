package chronoindex
object Main {
  def main(args: Array[String]): Unit = {
    val rng = new scala.util.Random(2026)
    val values = Vector.tabulate(12000)(i => (i/400)*100 + rng.nextInt(25))
    val idx = new ChronoIndex(values,32,4)
    var verified=0L; var baseline=0L
    for(i <- 0 until 40) {
      val start=rng.nextInt(values.size-32+1)
      val q=values.slice(start,start+32)
      val a=idx.linear(q,5); val b=idx.search(q,5)
      require(a.hits==b.hits && b.verified+b.pruned==a.verified)
      verified+=b.verified; baseline+=a.verified
    }
    println(s"synthetic queries=40 exhaustiveCandidates=$baseline exactVerifications=$verified")
    println(f"candidate reduction: ${100.0*(1.0-verified.toDouble/baseline)}%.2f%%")
  }
}
