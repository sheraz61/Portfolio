---
title: "Why the Servers You Rent and the Servers You Own Make Completely Different Promises"
date: "2026-09-14"
description: "Cloud rentals vs. self-hosted bare metal: weighing operational convenience, vendor boundaries, cost predictability, and strategic control for modern engineering teams."
tags: ["Cloud Computing","Infrastructure","DevOps","Architecture"]
sections: ["ddia","system-design","devops"]
ddiaChapter: 1
cover: "/images/blog/why-the-servers-you-rent-and-the-servers-you-own-make-completely-different-promises/fig-01.png"
---

Two teams can build the same product on the same day. One rents its infrastructure from a cloud vendor. The other buys racks and runs them in a room down the hall. Five years later, they are running two different kinds of businesses, not because the code looks different, but because of what each team quietly agreed to be responsible for on day one.

That’s the thread running through today’s reading in Designing Data-Intensive Applications, by **Martin Kleppmann** and **Chris Riccomini**. Cloud versus self-hosting, distributed systems, microservices, serverless, and, by the end, something I didn’t expect a systems book to spend real time on, the law. Here’s everything the way I understood it.

![](/images/blog/why-the-servers-you-rent-and-the-servers-you-own-make-completely-different-promises/fig-01.png)

## Cloud vs Self-Hosting

The rule of thumb the book gives is simple to say and harder to apply. Whatever is core to your business or gives you a real edge, build it yourself. Whatever is routine, commodity work that every company needs but nobody wins by doing better, hand it to a vendor. A bank doesn’t gain anything by running its own email servers. It gains plenty by owning how its fraud detection works.

Renting from the cloud gets you moving fast. Spinning up a new service takes minutes instead of a procurement cycle. Scaling up when traffic spikes is a config change, not a forklift. Someone else patches the operating system, replaces the failed disk, and answers the 3am pager for hardware problems.

That convenience costs you something. You give up a layer of control, since you’re now working within whatever the vendor decided to expose to you. Depending too heavily on one vendor’s specific tools makes leaving painfully expensive later, a trap known as **vendor lock-in**. Costs that looked cheap at small scale can turn brutal at large scale. Security becomes a shared responsibility instead of one you fully own, and where that line sits depends on the service model you’re using. The vendor usually covers the physical hardware and the hypervisor underneath you. You still own identity and access management, application security, data permissions, and secrets. Cloud doesn’t remove that responsibility, it just moves where the boundary sits. And if the provider goes down, your product goes down with it, whether or not your own code did anything wrong.

Self-hosting flips every one of those trade-offs. Full control over the hardware and the stack. The freedom to tune a system precisely around one specific workload instead of a generic offering built for everyone. It can get cheaper too, but only at large, predictable scale, and only if you’re comparing the right numbers. The real comparison isn’t your server cost against a cloud bill. It’s total cost of ownership, power, cooling, networking, redundant hardware, and the staff who keep it all running, against what the cloud vendor was charging you to handle all of that instead.

There isn’t a universal right answer here, and the book is honest about that. The right call depends on your team’s skills, the shape of your workload, and what your organization prioritizes. Most serious companies land somewhere in the middle, renting some things and owning others, rather than picking a side and committing to it entirely.

## What “Cloud Native” Actually Means

Cloud native gets thrown around loosely, so it’s worth being precise about it. It doesn’t just mean software that happens to run somewhere in the cloud. A cloud native system is built from day one to depend on cloud services, not just deployed onto a rented machine and left alone. Snowflake and Google BigQuery are good examples, entire products built around the assumption that storage and compute live in someone else’s datacenter and scale independently.

This connects to a bigger idea about abstraction, one that shows up everywhere in software, not just the cloud. Higher-level tools tend to fit specific use cases well. If your problem matches what a higher-level system was built for, using that system will usually solve your problem faster than building your own version from scratch. But if nothing at that higher level fits your need, building from lower-level components becomes the only option left.

## Distributed Systems vs a Single Machine

A system made of several machines talking to each other over a network is a distributed system, and each participating machine is called a node. Once you understand why teams choose to build one at all, a lot of modern architecture stops looking arbitrary.

**Scalability** is usually the first reason. When one machine runs out of room, whether that’s storage or processing power, you add another instead of trying to squeeze more out of the one you have. **Fault tolerance** is the second, if one node goes down, another keeps the system running instead of the whole product going dark. **Latency** matters too, a user in Mumbai gets a faster response from a server in Mumbai than one in Delhi, so spreading nodes geographically brings the system physically closer to the people using it. **Elasticity** lets you add machines during a busy period and shed them when things quiet down, keeping cost tied to demand. And in some cases the reason isn’t technical at all, certain countries **legally require** that specific data physically stay stored within their own borders.

![](/images/blog/why-the-servers-you-rent-and-the-servers-you-own-make-completely-different-promises/fig-02.png)

## Where Distributed Systems Start to Hurt

None of this comes free. Machines fail to reach each other over the network, sometimes for reasons neither side caused. Troubleshooting gets genuinely harder once a problem could be hiding on any one of many machines instead of one obvious place. Consistency turns into a real puzzle, one node updates its copy of the data while another hasn’t caught up yet, and now two parts of your system briefly disagree about the truth.

Distributed doesn’t automatically mean faster either, and this is the part that surprised me most. Even on a fast datacenter network, calling another service over the network is still far slower than calling a function inside your own process. Every request that crosses that network boundary has to plan for the possibility of failure, a timeout, an overloaded service on the other end, a connection that just never comes back. The moment a function call turns into a network call, failure becomes part of the API, not an edge case you can bolt on later. Going distributed solves specific problems. It never removes complexity, it just relocates it.

## Microservices: Breaking One Big Application Into Many Small Ones

Microservices take that distributed idea and apply it deliberately to how an application itself gets structured. Instead of one large codebase doing everything, you split the work into small services, each with one clearly defined purpose, each exposing its own API that other services call over the network, each owned by one team responsible for keeping it running.

The upside is real. Teams update their own service without waiting on everyone else’s release schedule. Each service gets exactly the hardware it needs instead of sharing one large, generically sized deployment. Hiding implementation details behind an API means a team can rewrite what’s happening inside their service without breaking anyone depending on it. Most teams also give each service its own database rather than sharing one across services, keeping that same independence all the way down to the data layer.

That independence creates a real problem the moment something needs to happen across more than one service. Say an order gets placed, the payment succeeds, and then inventory comes back and says the item’s out of stock. There’s no single database transaction holding all three of those together anymore, since each service owns its own data and its own database. Now you’re dealing with partial failure, retries that have to be safe to run twice without double-charging anyone, and a system that’s consistent eventually instead of instantly. Patterns like **sagas** and compensating actions exist specifically for this, undoing the payment and the order if inventory can’t deliver, instead of pretending the whole flow was ever one atomic step.

![](/images/blog/why-the-servers-you-rent-and-the-servers-you-own-make-completely-different-promises/fig-03.png)

The cost shows up in everything each service now needs on its own, its own deployment pipeline, its own scaling rules, its own logging, its own monitoring, its own on-call engineer getting paged when something breaks. Multiply that by however many services you’re running and the operational load adds up fast. Orchestration tools like Kubernetes exist largely to absorb that load, handling scheduling, health checks, rolling deployments, and scaling so no team has to build that infrastructure themselves. It doesn’t remove the complexity that comes with running a distributed system, it just gives you a shared set of primitives for managing that complexity instead of everyone reinventing it. Standards like OpenAPI and gRPC do the same job for the contract between services, keeping client and server expectations lined up as both sides keep changing independently.

## Serverless: Renting by the Millisecond

Serverless, sometimes called function as a service, pushes the cloud idea one step further, handing the entire infrastructure layer over to the vendor. You write the function, the vendor decides where and how it runs, and you get billed only for the time your code runs instead of paying to keep a machine provisioned around the clock waiting for traffic.

The name is a little misleading, and worth clearing up. A server still runs your code every single time, you simply never see it, and two calls to the same function might land on two entirely different machines without you noticing either way. The label has spread beyond literal function execution too, tools like BigQuery and several Kafka offerings now describe themselves as serverless, using the word to signal that they scale automatically and bill based on usage rather than the number of machines you’ve provisioned. The trade-off is that you give up even more control over the environment your code runs in, and you inherit whatever constraints the platform sets, cold starts, execution time limits, concurrency caps, and behavior that can shift slightly between vendors.

## The Part of the Job That Isn’t Technical at All

Here’s where today’s reading took a turn I didn’t see coming. The architecture of a data system isn’t shaped only by technical goals. It’s shaped by the human needs of the organization it serves, and increasingly, by a responsibility engineers carry toward the people whose data they’re holding, not just toward the business paying their salary.

Since 2018, the GDPR has given people across much of Europe real legal control over their own personal data, and similar laws have followed elsewhere, California’s CCPA among them, with more countries building their own versions now. The core ideas repeat across most of these laws. Companies have to be clear about what data they’re collecting and why. Consent has to mean something. Data collected for one specific purpose shouldn’t quietly get reused for another. And people get a right that sounds simple until you try building it, the right to be forgotten, the right to ask a company to delete what it holds about them.

That last one turns into a real engineering problem the moment you look closely. A lot of data systems, this book included, lean heavily on structures built to never delete anything at all, append-only logs, immutable records kept that way on purpose because immutability makes systems faster and easier to reason about. Now try honoring a legal request to erase one specific record sitting in the middle of a structure explicitly designed to never erase anything. That tension is exactly why this counts as engineering work, not just legal paperwork.

A few real approaches exist. You can pseudonymize or anonymize the data so it can no longer be traced back to a person. In some architectures, you can encrypt data up front and destroy the key instead of hunting down every copy of it, making the data unreadable rather than physically erased, which reduces the risk without automatically satisfying every legal definition of deletion. You can mark records as deleted and cut off access to them, even if the raw bytes linger somewhere. Or you can set retention policies that expire data automatically instead of keeping it forever by default. Perfect deletion isn’t always achievable. Reducing the risk deliberately is still the job.

Storing data was never free, even when the storage itself is cheap. The real cost includes the risk of reputational damage and legal liability if that data ever leaks, and the cost of proving, if asked, that you handled it lawfully the whole time. That’s the real argument behind data minimization, sometimes known by its German name, Datensparsamkeit. Sometimes the right engineering decision is choosing not to collect or store something at all, keeping only what a system needs for the specific job it was collected for. That idea runs directly against the instinct behind “big data” thinking, storing everything speculatively just in case it turns out useful someday.

The same responsibility shows up again around AI, and it connects straight back to the data pipeline this whole article has been about. Once a model is making real decisions, approving a loan, screening a job application, pricing an insurance premium, the question stops being just whether the model works, and becomes where its training data came from, how it was labeled, which groups are actually represented in it, and whether anyone is watching what it does after it ships. Skip those questions and bias doesn’t stay theoretical. It shows up as discrimination, unfair outcomes, people losing trust in the system, and in plenty of cases, real legal consequences for the company running it. Fairness stops being optional at that point. It becomes something engineers have to design for on purpose, not something that happens by accident.

## The Trade-Off Was Never Just Technical

Every choice in today’s reading came down to the same kind of trade-off. Renting infrastructure trades control for convenience. Going distributed trades simplicity for scale and resilience. Splitting a system into microservices trades a single, simpler deployment for independence between teams. And collecting more data trades short-term usefulness for long-term legal and reputational risk you’re stuck carrying.

The line that stuck with me hardest today wasn’t really about technology at all. When you’re deciding what a data system should do, it’s not enough to ask what’s technically possible. You have to ask what’s right, and what’s legal, too.

That’s day two. Next up is nonfunctional requirements, reliability, scalability, maintainability, the things you need to nail down before you can even design how a system replicates or partitions its data.

If you’ve hit the right-to-be-forgotten problem in a real system you’ve built, I’d like to hear how you handled it.
