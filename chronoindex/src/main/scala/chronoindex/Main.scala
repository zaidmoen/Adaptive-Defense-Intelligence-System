package chronoindex
object Main {
  def main(args: Array[String]): Unit = {
    if(args.nonEmpty) {
      require(args.length==5,"Usage: <integer-lines-file> <window> <block> <query-offset> <k>")
      val source=scala.io.Source.fromFile(args(0),"UTF-8")
      val values=try source.getLines().filter(_.trim.nonEmpty).map(_.trim.toInt).toVector finally source.close()
      val w=args(1).toInt; val b=args(2).toInt; val offset=args(3).toInt; val k=args(4).toInt
      require(offset>=0 && offset<=values.size-w)
      val idx=new ChronoIndex(values,w,b)
      val result=idx.search(values.slice(offset,offset+w),k)
      result.hits.foreach(h=>println(s"${h.offset},${h.distanceSquared}"))
      println(s"verified=${result.verified} pruned=${result.pruned}")
      return
    }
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
