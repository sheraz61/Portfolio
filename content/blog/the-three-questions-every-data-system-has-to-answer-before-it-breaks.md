---
title: "The Three Questions Every Data System Has to Answer Before It Breaks"
date: "2026-11-04"
description: "A system that works correctly today is not a promise. It is a snapshot. Load increases. Hardware fails. A developer changes one line of code and quietly breaks an assumption that was never written down."
tags: ["Distributed Systems","DDIA","Software Development","Software Engineering","System Design Concepts"]
sections: ["ddia","system-design"]
ddiaChapter: 2
cover: "/images/blog/the-three-questions-every-data-system-has-to-answer-before-it-breaks/fig-01.png"
---

A system that works correctly today is not a promise. It is a snapshot.

Load increases. Hardware fails. A developer changes one line of code and quietly breaks an assumption that was never written down. The question was never “will things go wrong.” The question is how the system behaves when they do, how it grows when they have to, and how long it takes to understand it when someone new has to touch it.

That is what day six of Designing Data-Intensive Applications is about. Reliability, scalability, and maintainability are the three nonfunctional requirements the book says every data system has to get right. None of them are things you add at the end. They are decisions you make at the start, and the trade-offs between them are the reason two engineers can read the same requirements and build two completely different architectures.

![](/images/blog/the-three-questions-every-data-system-has-to-answer-before-it-breaks/fig-01.png)

## Reliability: Continuing to Work Correctly When Things Go Wrong

Reliability sounds simple. The system does what it is supposed to do. But the book is more precise than that.

A reliable system does four things:

-   It performs the function the user expected.
-   It tolerates the user making mistakes or using it in ways nobody anticipated.
-   Its performance holds up under the expected load and data volume.
-   And it prevents unauthorized access and abuse.

The last one is deliberately excluded from the rest of the chapter, because security is mostly a prevention problem. You cannot undo a breach. A system that has been compromised and had its data accessed has already failed in a way that cannot be recovered from. The other three are tolerability problems, things that can, in principle, be survived.

## Fault vs Failure: The Distinction That Actually Matters

The book draws a line between two words that engineers often use interchangeably, and the distinction is important enough to be worth holding separately.

A **fault** is when one part of a system stops working correctly. A single hard drive malfunctions. One machine in a cluster crashes. An external service the system depends on has an outage. Something broke, but the rest of the system is still there.

A **failure** is when the system as a whole stops providing the required service to the user. It does not meet its SLO anymore. The user gets nothing, or gets the wrong thing.

The book’s example makes the line between them concrete. If a hard drive stops working, the hard drive has failed. If that hard drive is the only one in the system, the whole system has also failed. But if the system runs across multiple hard drives, the failure of one is only a fault at the system level, because the rest of the system might be able to keep going by reading from another copy. Whether a broken component becomes a system failure depends entirely on whether the system was designed to tolerate it.

This is what **fault tolerance** means. A system is fault-tolerant if it continues providing its required service in spite of certain faults. A component that the system cannot tolerate failing is called a single point of failure, or SPOF, because a fault in that component automatically escalates into a failure of the whole thing.

The social network case study from earlier in the book is a clean example. During fan-out, a machine handling timeline updates might crash. For that process to be fault-tolerant, another machine has to be able to take over without missing any posts, and without duplicating them. That exact guarantee has a name, exactly-once semantics, and the book covers it properly in a later chapter.

## Hardware, Software, and Human Faults

Faults come from three distinct sources, and they fail in very different ways.

Hardware faults are mostly uncorrelated. If one disk fails, the others are likely fine, at least for a while. But the numbers add up at scale. About two to five percent of magnetic hard drives fail per year. A cluster with ten thousand disks should expect one failure per day. About one in a thousand machines has a CPU core that occasionally returns the wrong computation result, sometimes crashing, sometimes just silently returning a bad answer. At small scale, replacing broken hardware when it breaks is a reasonable strategy. At large scale, hardware faults are normal operating conditions, not emergencies.

The traditional response is redundancy, RAID for disks, dual power supplies for servers, diesel generators for datacenters. It works well when failures are independent. In practice they are more correlated than anyone would like, and whole racks or whole datacenters still go down. Hardware redundancy keeps individual machines running longer. It does not protect against losing a whole datacenter. Distributed systems, designed to tolerate faulty nodes at the software level, do.

Software faults are harder because they are often highly correlated. When many nodes run the same software, they run the same bugs. One fault can take every node down at exactly the same moment. The book gives two examples worth remembering. On June 30, 2012, a leap second triggered a Linux kernel bug that hung many Java applications simultaneously, taking down several internet services at once. A firmware bug caused all SSDs of certain models to fail after exactly 32,768 hours of operation, rendering all of them unrecoverable at the same time. The bugs behind these failures lay dormant for years, waiting for an unusual set of circumstances to trigger them. There is no single fix, just a list of things that help: careful thinking about assumptions, thorough testing, process isolation, allowing processes to crash and restart instead of getting stuck, and monitoring system behavior in production.

Human faults are the most underestimated category. One study found that configuration changes by operators were the leading cause of large internet service outages. Hardware faults played a role in only ten to twenty-five percent of cases. The instinct is to blame the person who made the change. The book pushes back on that. What gets called human error is usually a symptom of a system that made the wrong action too easy and the right action too hard. Blaming individuals discourages honest reporting, which is exactly the information you need to fix the underlying system. The better response is blameless postmortems, where people share full details about what happened without fear of punishment so the organization can learn and prevent similar problems in future.

## Why Reliability Is Not Optional

The book makes a point that is easy to skip past. Reliability is not only for nuclear power stations and air traffic control. Bugs in business applications cause lost productivity and legal exposure when figures are reported incorrectly. Ecommerce outages cost revenue and reputation. A temporary outage of a few minutes or hours is usually tolerable. Permanent data loss or corruption is not.

The example the book uses to make this real is the UK Post Office Horizon scandal. Between 1999 and 2019, hundreds of sub-postmasters were convicted of theft or fraud because the Horizon accounting software showed shortfalls in their accounts. Many of those convictions were eventually overturned when it became clear that the shortfalls were caused by software bugs. What made this possible was an assumption in English law that computers operate correctly unless there is evidence to the contrary. The people convicted were not given that evidence. Some were imprisoned. Some declared bankruptcy. Some died by suicide.

Software engineers may laugh at the idea that any system could be considered bug-free by default. The book’s point is that the consequences of unreliable software are not always a slow dashboard or a failed API call. Sometimes they are people’s lives.

## Scalability: Reliability Across Time

A system that works reliably today may not work reliably at ten times the load. Scalability is the ability of a system to cope with increased load without breaking. The book is careful to define what that means in practice, because “is this system scalable” is not a useful question. The useful questions are what happens if load grows in a specific way, what options exist for handling that growth, and when the current architecture hits its limits based on current projections.

Before answering any of those, you need to understand your current load. Load is often measured as throughput, requests per second, gigabytes of new data per day, or checkouts per hour. Sometimes what matters is a peak value rather than an average, the number of simultaneously online users in the social network case study is that kind of metric. Other statistical characteristics matter too. The ratio of reads to writes in a database. The cache hit rate. The number of followers per user. Whether your bottleneck is driven by the average case or a small number of extreme cases.

Once you have a clear picture of current load, there are two ways to look at growth. The first is keeping resources fixed and watching what happens to performance as load increases. The second is deciding how much you would need to increase resources to keep performance constant as load grows. The goal is usually to stay within SLA requirements while keeping operating costs as low as possible.

## Vertical, Horizontal, and Shared-Nothing

The simplest response to needing more capacity is vertical scaling, moving to a bigger machine with more CPU cores, more RAM, more storage. Individual CPU cores are not getting meaningfully faster anymore, but you can still buy or rent machines with more of them. The problem with this approach is cost. A machine with twice the hardware resources typically costs significantly more than twice as much, and because of internal bottlenecks, it is unlikely to actually handle twice the load.

**Shared-memory architecture** is the technical name for this, all threads in the same process sharing the same RAM on one machine. The cost grows faster than linearly, while the performance gains do not.

**Shared-disk architecture** uses several machines with independent CPUs and RAM but a common disk array, connected by fast network-attached storage or a storage area network. This was a common pattern for on-premises data warehousing workloads. Contention and locking overhead limit how far this approach scales.

**Shared-nothing architecture,** also called **horizontal scaling** or **scaling out**, distributes work across multiple nodes that each have their own CPUs, RAM, and disks. Coordination happens at the software level over a regular network. This approach has the potential to scale linearly, lets you use whatever hardware gives the best price-to-performance ratio at any given time, and can survive the loss of an entire datacenter by distributing data across regions. The downsides are real too. It requires explicit sharding, which adds operational and design complexity, and it brings all the distributed systems problems discussed earlier in this series.

Some modern cloud-native databases add a variation on this by separating storage and compute entirely, with multiple compute nodes sharing access to the same storage service. This is different from a traditional shared-disk architecture, because instead of exposing a generic filesystem or block device interface, the storage service exposes an API designed specifically for the needs of the database, which sidesteps the locking and contention problems.

The book is explicit about something that often gets lost in architecture discussions. There is no magic scaling sauce. A system handling 100,000 requests per second at one kilobyte each looks nothing like a system handling 3 requests per minute at two gigabytes each, even though both process one hundred megabytes per second. An architecture built for today’s load will probably need rethinking when load grows by an order of magnitude. For a fast-growing service, this is expected. Planning for scale more than one order of magnitude ahead is usually wasted effort or a premature constraint on the system’s flexibility.

The general scalability principle the book offers is to break a system into smaller components that can operate largely independently. This is the underlying idea behind microservices, sharding, stream processing, and shared-nothing architectures. The hard part is knowing where to draw the boundaries. And the book adds a counterpoint that is easy to overlook. Not making things more complicated than necessary is also a scalability principle. A single-machine database that handles today’s load is better than a complicated distributed setup that handles today’s load. Autoscaling is useful when load is unpredictable. For predictable load, a manually scaled system has fewer operational surprises.

## Maintainability: Designing for the Engineers Who Come Next

Software does not wear out. It does not suffer material fatigue or corrosion. It breaks in different ways. Requirements change. Dependencies are updated in ways that break existing behavior. Bugs surface years after the code was written. The environment the software was designed for shifts.

Most of the cost of software is not in writing the initial version. It is in maintaining it over time, fixing bugs, adapting it to new platforms, extending it for new use cases, paying down technical debt, keeping it running while the world around it changes. Every system that survives long enough eventually becomes a legacy system. Designing with maintainability in mind is designing with the people who will maintain it in mind.

The book breaks maintainability into three principles.

**Operability** means making it easy for the operations team to keep the system running. Monitoring tools need to be able to inspect key metrics. The system should not depend on individual machines, so nodes can be taken offline for maintenance while the service keeps running. Documentation should describe actual behavior in a way that operators can rely on. Default configurations should be sensible, but administrators should be able to override them. Self-healing where it makes sense, but with manual controls available when automation is not enough. Predictable behavior, because surprises in production are the most expensive kind. The book notes that a good operations team can often work around bad software, but good software cannot run reliably with a bad operations culture. Both sides matter.

**Simplicity** means managing complexity deliberately. As systems grow, they tend to accumulate complexity that nobody planned for. Hidden assumptions. Unexpected interactions between components. Historical decisions that made sense once and now constrain everything around them. A system that is hard to reason about is also a system where bugs hide, where changes have unintended consequences, and where new engineers slow down because they cannot form a reliable mental model of how the pieces fit together. A project mired in complexity is sometimes called a big ball of mud.

The book distinguishes essential complexity from accidental complexity. Essential complexity is inherent in the problem. Building a distributed transaction system is genuinely hard. Accidental complexity is what you add because of the limitations of your tools or approach. The book is careful to note that this distinction is useful but not clean, because the boundary between essential and accidental shifts as better tools become available.

Abstraction is the best tool for managing complexity. A good abstraction hides a large amount of implementation detail behind a clean, simple-to-understand interface. SQL is the book’s example. It hides complex disk structures, concurrent access from other clients, and crash-recovery mechanics behind a clean query language. When programming in any high-level language, you are using machine code and CPU registers. You are just not thinking about them directly. High-level languages are abstractions, and they work because the abstraction is clean enough that you can build correct programs without knowing what is below.

**Evolvability** means making it easy for engineers to change the system in the future. Requirements do not stay fixed. Business priorities change. Users ask for things nobody anticipated. Legal or regulatory requirements appear. Platforms that were assumed to be stable turn out not to be. A system designed with evolvability in mind anticipates this, not by predicting specific changes, but by keeping the design loosely coupled and easy to modify.

The book uses the term evolvability rather than agility deliberately. Agile is a specific set of organizational working patterns. Evolvability is a property of the system itself. Loosely coupled, simple systems are generally easier to modify than tightly coupled, complex ones. One concrete factor that makes change harder is irreversibility. Migrating from one database to another while keeping the option to roll back is much lower risk than a migration you cannot reverse. Minimizing irreversibility is a practical way to keep future options open.

## The Trade-offs Between All Three

Reliability, scalability, and maintainability pull on each other, and getting all three right simultaneously is the actual engineering challenge.

Building for higher reliability, more redundancy, more fault-tolerance mechanisms, often adds complexity. More complexity makes the system harder to maintain. Designing for easy maintainability by keeping things simple and loosely coupled can limit the options for scaling. Scaling aggressively by distributing work across many nodes creates the exact distributed systems problems that make reliability harder to reason about.

None of these is an absolute. Sometimes it is reasonable to sacrifice reliability in order to reduce development cost, particularly when building a prototype for an unproven market. But the book asks for that to be a conscious decision, not an accident. Being aware that you are cutting corners and keeping the potential consequences in mind is different from not realizing they exist.

The broader point is that none of these three requirements can be treated as a checkbox. Reliability is not something you add after the features are done. Scalability is not a feature you build when you run out of headroom. Maintainability is not about writing good comments. All three are shaped by the decisions you make on day one, and they keep accumulating interest on every decision you defer.

That’s day six. Next I want to get into data models and query languages, how the structure you choose to represent data shapes everything that comes after it.

If a reliability, scalability, or maintainability decision has come back to bite a system you worked on, I would like to hear which one it was.
