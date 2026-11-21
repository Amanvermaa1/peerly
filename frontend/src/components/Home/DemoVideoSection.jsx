function DemoVideoSection() {
  return (
    <section className="w-full py-20 px-6 bg-stone-50">
      <div className="max-w-6xl mx-auto">

        {/* Heading */}
        <div className="text-center mb-12">
          <h2 className="text-3xl md:text-4xl font-bold text-stone-900">
            See Peerly in Action
          </h2>

          <p className="mt-4 text-stone-600 max-w-2xl mx-auto">
            Watch a quick walkthrough of Peerly to see how you can track
            coding progress, follow question sheets, analyze your profiles, and
            prepare for placements — all from one student dashboard.
          </p>
        </div>

        {/* Video Container */}
        <div className="relative w-full overflow-hidden rounded-2xl shadow-xl aspect-video">
          <iframe
            className="absolute top-0 left-0 w-full h-full"
            src="https://www.youtube.com/embed/I6N0fAbrXtY"
            title="Peerly Project Demo"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        </div>

      </div>
    </section>
  );
}

export default DemoVideoSection;