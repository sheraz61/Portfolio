import type { Faq } from '@/lib/profile'

/*
 * Short, direct answers about Sheraz. The same text is in the FAQPage schema on this page and in
 * /llms.txt, which is what search and AI answer engines quote. The answers stay in the HTML when
 * collapsed, so crawlers read them all.
 */
export function FaqSection({ faqs }: { faqs: Faq[] }) {
    return (
        <section className="border-b border-border" aria-labelledby="faq-heading">
            <div className="mx-auto max-w-5xl px-6 py-16 sm:py-24">
                <p className="font-mono text-xs uppercase tracking-wider text-primary">Quick answers</p>
                <h2 id="faq-heading" className="mt-3 max-w-xl text-balance text-3xl font-semibold tracking-tight sm:text-4xl">
                    Frequently asked questions
                </h2>

                <div className="mt-8 divide-y divide-border border-y border-border">
                    {faqs.map((faq, i) => (
                        <details key={faq.question} className="group py-5" open={i === 0}>
                            <summary className="flex cursor-pointer list-none items-center justify-between gap-6 text-pretty font-medium text-foreground [&::-webkit-details-marker]:hidden">
                                <h3 className="text-base sm:text-lg">{faq.question}</h3>
                                <span
                                    aria-hidden
                                    className="shrink-0 font-mono text-lg leading-none text-muted-foreground transition-transform group-open:rotate-45"
                                >
                                    +
                                </span>
                            </summary>
                            <p className="mt-3 max-w-3xl text-pretty leading-relaxed text-muted-foreground">{faq.answer}</p>
                        </details>
                    ))}
                </div>
            </div>
        </section>
    )
}
