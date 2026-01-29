import { ReactNode } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useLocation } from 'react-router-dom';
import { Navbar } from './Navbar';

interface PageWrapperProps {
  children: ReactNode;
  showNavbar?: boolean;
}

const pageVariants = {
  initial: {
    opacity: 0,
    y: 10,
  },
  animate: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.4,
      ease: [0.25, 0.1, 0.25, 1],
    },
  },
  exit: {
    opacity: 0,
    y: -10,
    transition: {
      duration: 0.3,
    },
  },
};

export const PageWrapper = ({ 
  children, 
  showNavbar = true 
}: PageWrapperProps) => {
  const location = useLocation();

  return (
    <>
      {showNavbar && <Navbar />}
      <AnimatePresence mode="wait">
        <motion.main
          key={location.pathname}
          variants={pageVariants}
          initial="initial"
          animate="animate"
          exit="exit"
          className={showNavbar ? 'pt-16' : ''}
        >
          {children}
        </motion.main>
      </AnimatePresence>
    </>
  );
};
