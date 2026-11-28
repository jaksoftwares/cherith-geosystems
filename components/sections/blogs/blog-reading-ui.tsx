"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useScroll, useSpring, AnimatePresence } from "framer-motion";
import Link from "next/link";
import { ArrowLeft, Calendar, Clock, Check } from "lucide-react";
import { optimizeImage } from "@/lib/utils";
import { ArticleBody } from "@/components/blog/article-body";
import { ShareButtons } from "@/components/blog/share-buttons";
import { useBlogTracking } from "@/components/blog/use-blog-tracking";

type BlogItem = {
  slug: string;
  title: string;
  excerpt?: string;
  category: string;
  author: string;
  date: string;
  readingTime: string;
  image: string;
  content: string;
};

/** `preview` (admin preview page) turns reader tracking off. */
export function BlogReadingUI({ blog, preview = false }: { blog: BlogItem; preview?: boolean }) {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 100, damping: 30, restDelta: 0.001 });
  const [showToast, setShowToast] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const { trackShare } = useBlogTracking(blog.slug, endRef, !preview);

  useEffect(() => {
    if (!showToast) return;
    const t = setTimeout(() => setShowToast(false), 3000);
    return () => clearTimeout(t);
  }, [showToast]);

  const isCompanyAuthor = /cherith|team/i.test(blog.author);

  const share = (
    <ShareButtons
      title={blog.title}
      text={blog.excerpt}
      onShared={(channel) => {
        trackShare(channel);
        if (channel === "copy") setShowToast(true);
      }}
    />
  );

  return (
    <>
      {/* Top Scroll Progress Bar */}
      <motion.div className="fixed top-0 left-0 right-0 h-1.5 bg-brand-red z-50 origin-left" style={{ scaleX }} />

      {/* Blog Article Hero Header */}
      <section className="relative min-h-[60vh] flex items-center justify-center pt-24 pb-12 overflow-hidden bg-gray-900 group">
        <motion.div
          initial={{ scale: 1.1 }}
          animate={{ scale: 1 }}
          transition={{ duration: 1.5, ease: "easeOut" }}
          className="absolute inset-0 z-0"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={optimizeImage(blog.image, 1920)}
            alt=""
            className="absolute inset-0 w-full h-full object-cover object-center opacity-40 blur-[2px] transition-all duration-700 group-hover:blur-none group-hover:opacity-50"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-gray-900 via-gray-900/70 to-brand-blue/80 transition-colors duration-700"></div>
        </motion.div>

        <div className="container mx-auto px-4 md:px-8 relative z-10 max-w-4xl pt-10">
          <Link
            href="/blogs"
            className="inline-flex items-center gap-2 text-gray-300 hover:text-white mb-8 uppercase tracking-wider text-sm font-semibold transition-colors focus:ring-2 focus:ring-brand-red rounded-lg px-2 py-1 -ml-2"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Blogs
          </Link>

          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }} className="mb-6">
            <span className="bg-brand-red text-white text-xs font-bold uppercase tracking-widest px-3 py-1.5 rounded shadow-lg">
              {blog.category}
            </span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="text-4xl md:text-5xl lg:text-6xl font-extrabold font-cherith text-white leading-tight mb-8"
          >
            {blog.title}
          </motion.h1>

          <div className="flex flex-wrap items-center gap-6 text-sm font-medium text-gray-300 uppercase tracking-wider border-t border-gray-100/20 pt-6">
            <span className="flex items-center gap-2 border-r border-gray-600 pr-6">By {blog.author}</span>
            <span className="flex items-center gap-1.5 border-r border-gray-600 pr-6">
              <Calendar className="w-4 h-4 text-brand-red" /> {blog.date}
            </span>
            <span className="flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-brand-red" /> {blog.readingTime}
            </span>
          </div>
        </div>
      </section>

      {/* Reading Container with Sticky Share Bar */}
      <section className="py-16 md:py-20 bg-white relative">
        <div className="container mx-auto px-4 md:px-8 max-w-6xl flex flex-col lg:flex-row gap-12 relative">
          {/* Left Sticky Sidebar (Desktop) */}
          <div className="hidden lg:block w-16 flex-shrink-0 relative">
            <div className="sticky top-40">{share}</div>
          </div>

          {/* Main Article Content */}
          <div className="max-w-3xl flex-grow min-w-0">
            <ArticleBody content={blog.content} />
            <div ref={endRef} aria-hidden="true" />

            {/* Share (all screen sizes) */}
            <div className="mt-12 rounded-2xl border border-gray-200 bg-gray-50 p-6">
              <p className="font-cherith text-lg font-bold text-brand-blue">Found this useful? Share it.</p>
              <p className="mt-1 text-sm text-gray-600">Send it to someone who is buying land or planning a project.</p>
              <div className="mt-4">
                <ShareButtons
                  layout="row"
                  title={blog.title}
                  text={blog.excerpt}
                  onShared={(channel) => {
                    trackShare(channel);
                    if (channel === "copy") setShowToast(true);
                  }}
                />
              </div>
            </div>

            {/* Author Block */}
            <div className="mt-8 flex items-center gap-4 border-t border-gray-200 pt-8">
              <div className="w-14 h-14 bg-brand-blue rounded-full flex items-center justify-center text-white font-extrabold font-cherith text-xl shadow-lg ring-4 ring-brand-blue/20">
                {blog.author.charAt(0)}
              </div>
              <div>
                <p className="text-xs font-bold text-brand-red uppercase tracking-widest leading-none mb-1">Written by</p>
                <p className="text-brand-blue font-bold text-lg font-cherith">{blog.author}</p>
                <p className="text-gray-500 text-sm">
                  {isCompanyAuthor ? "Licensed land surveyors and GIS specialists, Nairobi" : "Cherith GeoSystems"}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <AnimatePresence>
        {showToast && (
          <motion.div
            initial={{ opacity: 0, y: 50, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.9 }}
            role="status"
            className="fixed bottom-10 left-1/2 -translate-x-1/2 z-50 bg-gray-900 text-white px-6 py-3 rounded-full shadow-2xl flex items-center gap-3 border border-gray-700/50"
          >
            <div className="w-6 h-6 rounded-full bg-emerald-500 flex items-center justify-center">
              <Check className="w-3.5 h-3.5" />
            </div>
            <span className="text-sm font-bold tracking-wide">Link copied</span>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
