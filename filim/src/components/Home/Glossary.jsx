'use client';
import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

// White since 23 Nov: on the festival page it now sits between the (black)
// Festival Awards and the (black) Jury, so the sections alternate - Francois.
// `dark` (FILM6 V2): the panel-grey band of the new dark design.
const Glossary = ({ mainTitle, subtitle, items, dark = false }) => {
    const [openIndex, setOpenIndex] = useState(null);

    if (!items || items.length === 0) return null;

    const toggle = (index) => {
        setOpenIndex(openIndex === index ? null : index);
    };

    return (
        <div className={`w-full py-20 px-4 lg:px-20 ${dark ? "bg-panel" : "bg-white"}`}>
            {/* {subtitle && (
                <p className="text-center text-[#c9a84c] tracking-[0.3em] text-sm uppercase mb-3">
                    {subtitle}
                </p>
            )} */}
            {/* Gold underline */}
            {/* {subtitle && (
                <div className="flex justify-center mb-6">
                    <div className="w-12 h-[2px] bg-[#c9a84c]" />
                </div>
            )} */}
            {mainTitle && (
                <h2 className={`text-center text-4xl md:text-5xl mb-14 ${dark ? "text-white font-display font-semibold" : "text-black font-serif"}`}>
                    {mainTitle}
                </h2>
            )}

            <div className="w-full">
                {items.map((item, index) => (
                    <div
                        key={index}
                        className={`border-b ${dark ? "border-white/10" : "border-gray-200"}`}
                    >
                        <button
                            type="button"
                            onClick={() => toggle(index)}
                            className="w-full flex items-center justify-between py-5 text-left group"
                        >
                            <div className="flex items-center gap-6">
                                <span className={`text-sm font-semibold w-8 shrink-0 ${dark ? "text-ice" : "text-[#0e88b3]"}`}>
                                    {String(index + 1).padStart(2, "0")}
                                </span>
                                <span className={`text-lg font-semibold transition-colors ${dark ? "text-white font-body group-hover:text-ice" : "text-black group-hover:text-[#0e88b3]"}`}>
                                    {item.term}
                                </span>
                            </div>
                            <span className={`text-2xl font-light ml-4 shrink-0 ${dark ? "text-ice" : "text-[#0e88b3]"}`}>
                                {openIndex === index ? "−" : "+"}
                            </span>
                        </button>

                        <AnimatePresence>
                            {openIndex === index && (
                                <motion.div
                                    initial={{ height: 0, opacity: 0 }}
                                    animate={{ height: "auto", opacity: 1 }}
                                    exit={{ height: 0, opacity: 0 }}
                                    transition={{ duration: 0.3 }}
                                    className="overflow-hidden"
                                >
                                    <p className={`pl-14 pb-6 leading-relaxed whitespace-pre-line ${dark ? "text-white/65 font-body" : "text-gray-600"}`}>
                                        {item.definition}
                                    </p>
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </div>
                ))}
            </div>
        </div>
    );
};

export default Glossary;