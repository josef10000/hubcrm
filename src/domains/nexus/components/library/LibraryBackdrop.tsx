import { motion } from 'framer-motion';

export function LibraryBackdrop({ color }: { color: string }) {
  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden -z-10" aria-hidden="true">
      <motion.div
        animate={{ x: [0, 30, -30, 0], y: [0, -30, 30, 0] }}
        style={{ backgroundColor: color }}
        transition={{ duration: 30, repeat: Infinity, ease: 'linear' }}
        className="absolute -top-40 -left-40 w-[600px] h-[600px] blur-[80px] rounded-full opacity-30 transition-colors duration-700 ease-out will-change-transform"
      />
      <motion.div
        animate={{ x: [0, -50, 50, 0], y: [0, 50, -50, 0] }}
        style={{ backgroundColor: color }}
        transition={{ duration: 40, repeat: Infinity, ease: 'linear' }}
        className="absolute -bottom-40 -right-40 w-[700px] h-[700px] blur-[100px] rounded-full opacity-20 transition-colors duration-700 ease-out will-change-transform"
      />
    </div>
  );
}
