import { useState } from 'react';

const STREAMS_DATA = {
  CS: {
    title: 'Computer Science & Engineering',
    color: 'from-blue-500/20 to-indigo-500/20 text-indigo-700 border-indigo-200',
    icon: '💻',
    intro: 'Computer Science & Engineering (CSE) focuses on the theory, design, and applications of computers and computational systems. It is the driving force behind modern software systems, artificial intelligence, cloud architectures, and global network systems.',
    expect: [
      'Core focus on Algorithms, Data Structures, Software Engineering, and Database Management.',
      'Advanced specialization paths in Machine Learning, Cyber Security, Cloud Computing, and App Development.',
      'Extensive hands-on coding labs, system design challenges, and open-source project contributions.',
      'Strong math foundation including discrete structures, probability, and linear algebra.'
    ],
    reviews: [
      {
        name: 'Rohan Deshmukh',
        role: 'Tech Lead @ Google India',
        avatar: '👨‍💻',
        text: 'CSE is highly rewarding if you love continuous learning. The field shifts every few years. Focus on core problem-solving and algorithms rather than specific languages.'
      },
      {
        name: 'Priya Iyer',
        role: 'Founder @ AI Startup',
        avatar: '👩‍💻',
        text: 'The best part about CS is the leverage. You can build a product in your bedroom that reaches millions of users. It requires curiosity and high logical reasoning.'
      }
    ]
  },
  Electronics: {
    title: 'Electronics & Communication',
    color: 'from-amber-500/20 to-orange-500/20 text-amber-800 border-amber-200',
    icon: '⚡',
    intro: 'Electronics & Communication Engineering (ECE) bridges the gap between hardware systems and communication networks. It encompasses semiconductor physics, microcontrollers, VLSI designs, embedded programming, and signal processing systems.',
    expect: [
      'Intense study of Circuit Theory, Digital Signal Processing, and VLSI (Very Large Scale Integration).',
      'Hands-on experience with FPGAs, Microprocessors, Oscilloscopes, and Embedded Systems.',
      'Curriculum covering Wireless Communication, Internet of Things (IoT), and Radio Frequency engineering.',
      'Requires strong analytical reasoning and a fondness for physical-logical hardware integration.'
    ],
    reviews: [
      {
        name: 'Siddharth Sen',
        role: 'Senior VLSI Engineer @ Intel',
        avatar: '👨‍🔧',
        text: 'Hardware engineering is meticulous. Unlike software, you cannot easily patch a physical chip after fabrication. ECE is perfect for students who love both physics and computer architecture.'
      },
      {
        name: 'Meera Nair',
        role: 'IoT Architect @ Qualcomm',
        avatar: '👩‍🔧',
        text: 'Embedded systems and communications are the backbone of smart cities. Studying ECE prepares you for solid core engineering careers as well as tech roles.'
      }
    ]
  },
  Mechanical: {
    title: 'Mechanical Engineering',
    color: 'from-red-500/20 to-rose-500/20 text-rose-700 border-rose-200',
    icon: '⚙️',
    intro: 'Mechanical Engineering is one of the oldest and broadest disciplines, dealing with the design, analysis, manufacturing, and maintenance of mechanical systems. It covers thermodynamics, mechanics, robotics, and aerospace tech.',
    expect: [
      'Comprehensive study of Fluid Mechanics, Thermodynamics, Kinematics, and Material Sciences.',
      'Practical training in CAD/CAM softwares, CNC machining, and finite element analysis (FEA).',
      'Advanced paths in Automotive Design, Robotics & Automation, Aerospace, and Renewable Energy systems.',
      'High emphasis on physical mechanics, structural dynamics, and manufacturing pipelines.'
    ],
    reviews: [
      {
        name: 'Amit Patel',
        role: 'Principal Roboticist @ Tata Advanced Systems',
        avatar: '👨‍⚙️',
        text: 'Modern mechanical engineering is highly interdisciplinary. You will write code for robots, simulate thermal models, and test physical prototypes. It is highly tactile.'
      },
      {
        name: 'Kavita Rao',
        role: 'Aerospace Analyst @ ISRO',
        avatar: '👩‍⚙️',
        text: 'If you want to understand how things move, fly, or withstand pressure, mechanical is the stream. It requires solid visualization skills and a love for physics.'
      }
    ]
  },
  Civil: {
    title: 'Civil & Structural Engineering',
    color: 'from-emerald-500/20 to-teal-500/20 text-emerald-800 border-emerald-200',
    icon: '🏗️',
    intro: 'Civil Engineering deals with the built environment, including the design, construction, and maintenance of physical structures like bridges, roads, canals, dams, airports, and high-rise commercial infrastructures.',
    expect: [
      'Core themes: Structural Analysis, Soil Mechanics, Fluid Hydraulics, and Environmental Engineering.',
      'Usage of design suites like AutoCAD, Revit, and Staad Pro for structural simulations.',
      'Modules on Construction Management, Smart Infrastructure, and Sustainable Materials.',
      'Site inspections, geological surveying camps, and concrete testing laboratories.'
    ],
    reviews: [
      {
        name: 'Vikram Malhotra',
        role: 'Chief Project Manager @ L&T Infra',
        avatar: '👷',
        text: 'Civil engineering shapes the country. Seeing a bridge you designed become functional is an unmatched feeling. You need stamina, leadership, and a sense of scale.'
      },
      {
        name: 'Anjali Sharma',
        role: 'Structural Consultant @ AtkinsRealis',
        avatar: '👩‍💼',
        text: 'The transition to smart cities and sustainable building design has brought massive changes to civil. It is a stable, impactful engineering field.'
      }
    ]
  },
  Medical: {
    title: 'Medical / Bio-Sciences & Technology',
    color: 'from-purple-500/20 to-fuchsia-500/20 text-purple-700 border-purple-200',
    icon: '🩺',
    intro: 'Medical and Bio-sciences technology represents the intersection of engineering and biological systems. It covers Biomedical Engineering, Bioinformatics, and Clinical Informatics to design medical equipment, prosthetics, and digital healthcare platforms.',
    expect: [
      'Foundations of Human Anatomy & Physiology, Biochemistry, and Medical Instrumentation.',
      'Focus on Medical Imaging (MRI, Ultrasound), Biomaterials, and Genetic Engineering methodologies.',
      'Integrative courses on Biosensors, Neural Interfaces, and Healthcare Data Systems.',
      'Interactions with clinical environments, safety compliance certifications, and lab testing.'
    ],
    reviews: [
      {
        name: 'Dr. Sandeep Verma',
        role: 'Biomedical Lead @ Apollo Hospitals',
        avatar: '👨‍⚕️',
        text: 'Biomedical engineering bridges human biology with electronics and mechanics. Designing machines that keep hearts beating is incredibly purposeful.'
      },
      {
        name: 'Dr. Sunita Murthy',
        role: 'Bioinformatics Lead @ Biocon',
        avatar: '👩‍⚕️',
        text: 'From vaccine simulation to wearable health tracking, bio-sciences and tech are exploding. It is a fantastic career for students who have a passion for life sciences.'
      }
    ]
  }
};

export default function StreamSummariesPage() {
  const [activeStream, setActiveStream] = useState('CS');

  return (
    <div className="max-w-4xl mx-auto w-full px-6 py-8 animate-rise">
      <div className="mb-8 text-center sm:text-left">
        <h2 className="font-display text-3xl mb-2 text-ink">Engineering & Medical Streams</h2>
        <p className="text-ink/65 text-sm max-w-2xl">
          Explore the course curriculum, expectations, and honest reviews from industry professionals for each of our tracked career fields.
        </p>
      </div>

      {/* Tabs list */}
      <div className="flex flex-wrap gap-2 justify-center sm:justify-start border-b border-line pb-4 mb-6">
        {Object.keys(STREAMS_DATA).map((key) => {
          const isActive = activeStream === key;
          const data = STREAMS_DATA[key];
          return (
            <button
              key={key}
              onClick={() => setActiveStream(key)}
              className={`flex items-center gap-2 px-5 py-3 rounded-2xl border text-sm font-medium transition-all duration-300 cursor-pointer ${
                isActive
                  ? 'bg-ink text-paper border-ink shadow-sm scale-102'
                  : 'bg-paper hover:bg-paper-dim/40 text-ink/75 border-line'
              }`}
            >
              <span>{data.icon}</span>
              <span>{key}</span>
            </button>
          );
        })}
      </div>

      {/* Tab content */}
      {(() => {
        const data = STREAMS_DATA[activeStream];
        return (
          <div className="space-y-8 animate-rise">
            {/* Stream Image Banner */}
            <div className="w-full h-48 sm:h-64 rounded-3xl overflow-hidden border border-line shadow-sm bg-paper-dim">
              <img 
                src={`/images/${activeStream.toLowerCase()}.png`} 
                alt={`${data.title} Banner`}
                className="w-full h-full object-cover"
              />
            </div>

            {/* Introduction Card */}
            <div className={`p-6 sm:p-8 rounded-3xl border bg-gradient-to-br ${data.color} flex flex-col sm:flex-row gap-6 items-start`}>
              <div className="text-4xl sm:text-5xl p-4 bg-paper/85 rounded-2xl shadow-sm shrink-0">
                {data.icon}
              </div>
              <div className="space-y-3">
                <span className="text-xs uppercase tracking-widest text-ink/50 font-bold">Introduction</span>
                <h3 className="font-display text-2xl text-ink leading-tight">{data.title}</h3>
                <p className="text-ink/80 text-[15px] leading-relaxed font-body">{data.intro}</p>
              </div>
            </div>

            {/* Course Expectations */}
            <div className="bg-paper-dim/30 border border-line rounded-3xl p-6 sm:p-8">
              <h4 className="font-display text-xl text-ink mb-4">What to Expect in the Course</h4>
              <ul className="space-y-3">
                {data.expect.map((item, idx) => (
                  <li key={idx} className="flex gap-3 text-sm text-ink/75 leading-relaxed">
                    <span className="text-clay select-none mt-0.5">•</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Reviews from Professionals */}
            <div className="space-y-4">
              <h4 className="font-display text-xl text-ink">Reviews from Professionals</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {data.reviews.map((r, idx) => (
                  <div key={idx} className="bg-paper border border-line rounded-2xl p-5 flex flex-col justify-between hover:shadow-md transition-shadow">
                    <p className="text-sm text-ink/80 italic leading-relaxed mb-4">
                      "{r.text}"
                    </p>
                    <div className="flex items-center gap-3 pt-3 border-t border-line/60">
                      <div className="w-10 h-10 rounded-full bg-paper-dim flex items-center justify-center text-lg shadow-sm border border-line/45">
                        {r.avatar}
                      </div>
                      <div>
                        <h5 className="text-xs font-semibold text-ink">{r.name}</h5>
                        <p className="text-[10px] text-ink/50 uppercase tracking-wider">{r.role}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
