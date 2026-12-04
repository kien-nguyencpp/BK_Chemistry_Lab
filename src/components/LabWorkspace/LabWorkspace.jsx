import { useEffect, useState } from 'react';
import CalorimeterSvg from '../Equipment/CalorimeterSvg';
import ReactionRateSvg from '../Equipment/ReactionRateSvg';
import TitrationSvg from '../Equipment/TitrationSvg';
import InstructionPanel from '../InstructionPanel/InstructionPanel';
import './LabWorkspace.css';

// Micro-steps for Experiment 03 (Titration with full burette technique)
const TITRATION_STEPS = [
  { id: 1, title: 'Rửa & tráng buret', instruction: 'Tráng buret bằng nước cất, sau đó tráng bằng NaOH 0,1M.' },
  { id: 2, title: 'Lắp buret lên giá & đóng khóa', instruction: 'Kẹp buret thẳng đứng lên giá đỡ và đóng khóa buret.' },
  { id: 3, title: 'Đặt phễu & nạp NaOH', instruction: 'Đặt phễu cuống ngắn lên miệng buret và rót NaOH 0,1M vào.' },
  { id: 4, title: 'Đuổi bọt khí & chỉnh vạch 0', instruction: 'Mở khóa xả nhẹ để đuổi hết bọt khí dưới đầu vuốt nhọn, nhấc phễu và chỉnh vạch 0.' },
  { id: 5, title: 'Chuẩn bị bình Erlen', instruction: 'Hút 10 ml HCl bằng pipet vào erlen và thêm 2 giọt phenolphtalein.' },
  { id: 6, title: 'Chuẩn độ đến điểm kết thúc', instruction: 'Nhỏ từ từ NaOH từ buret, vừa nhỏ vừa lắc đến khi xuất hiện màu hồng nhạt bền.' },
];

export default function LabWorkspace({ experiment, onCompleteLab }) {
  const [examMode, setExamMode] = useState(false);

  // --- Exp 01 state ---
  const [step1, setStep1] = useState(1);
  const [hasThermometer, setHasThermometer] = useState(false);
  const [hasNaOH, setHasNaOH] = useState(false);
  const [isStirring, setIsStirring] = useState(false);
  const [temperature, setTemperature] = useState(25.0);

  // --- Exp 02 state ---
  const [trialIndex, setTrialIndex] = useState(0);
  const [isMixed, setIsMixed] = useState(false);
  const [isRunning, setIsRunning] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [turbidity, setTurbidity] = useState(0);
  const [trialTimes, setTrialTimes] = useState([]);
  const targetTimes = [40.0, 20.0, 10.0]; // Simulated Δt for 4ml, 8ml, 16ml Na2S2O3

  // --- Exp 03 state ---
  const [tStep, setTStep] = useState(1);
  const [isRinsed, setIsRinsed] = useState(false);
  const [isClamped, setIsClamped] = useState(false);
  const [isStopcockClosed, setIsStopcockClosed] = useState(false);
  const [hasFunnel, setHasFunnel] = useState(false);
  const [buretteLevel, setBuretteLevel] = useState(0);
  const [hasAirBubble, setHasAirBubble] = useState(true);
  const [meniscusAtZero, setMeniscusAtZero] = useState(false);
  const [hasHCl, setHasHCl] = useState(false);
  const [hasIndicator, setHasIndicator] = useState(false);
  const [volumeAdded, setVolumeAdded] = useState(0);
  const [isDripping, setIsDripping] = useState(false);

  const [logMessage, setLogMessage] = useState(
    'Bàn thí nghiệm đã sẵn sàng. Hãy thực hiện từng thao tác theo đúng quy trình.'
  );

  // Stopwatch timer for Exp 02
  useEffect(() => {
    if (experiment.id !== 'exp-02' || !isRunning) return;
    const id = setInterval(() => {
      setElapsed((prev) => {
        const next = Number((prev + 0.5).toFixed(1));
        const target = targetTimes[trialIndex];
        setTurbidity(Math.min(1, next / target));
        return next;
      });
    }, 100); // Fast-forward 5x for smooth UX
    return () => clearInterval(id);
  }, [experiment.id, isRunning, trialIndex]);

  const handleReset = () => {
    setStep1(1);
    setHasThermometer(false);
    setHasNaOH(false);
    setIsStirring(false);
    setTemperature(25.0);

    setTrialIndex(0);
    setIsMixed(false);
    setIsRunning(false);
    setElapsed(0);
    setTurbidity(0);
    setTrialTimes([]);

    setTStep(1);
    setIsRinsed(false);
    setIsClamped(false);
    setIsStopcockClosed(false);
    setHasFunnel(false);
    setBuretteLevel(0);
    setHasAirBubble(true);
    setMeniscusAtZero(false);
    setHasHCl(false);
    setHasIndicator(false);
    setVolumeAdded(0);
    setIsDripping(false);

    setLogMessage('Đã đặt lại bàn thí nghiệm.');
  };

  // --- Exp 01 Handlers ---
  const renderExp01 = () => (
    <div className="lab-workspace">
      <div className="lab-main">
        <div className="lab-toolbar">
          <div className="lab-readout">
            <span className="readout-label">Nhiệt độ:</span>
            <span className="readout-value mono">
              {hasThermometer ? `${temperature.toFixed(1)} °C` : '-- °C'}
            </span>
          </div>
          <div className="lab-toolbar-actions">
            <label className="exam-toggle">
              <input type="checkbox" checked={examMode} onChange={(e) => setExamMode(e.target.checked)} />
              <span>Exam Mode</span>
            </label>
            <button type="button" className="btn btn-secondary btn-sm" onClick={handleReset}>
              Làm lại
            </button>
          </div>
        </div>

        <div className="lab-canvas">
          <CalorimeterSvg
            hasThermometer={hasThermometer}
            hasNaOH={hasNaOH}
            isStirring={isStirring}
            temperature={temperature}
            onClickCalorimeter={() => {
              if (hasNaOH) {
                setIsStirring(true);
                setTemperature(31.5);
                setStep1((p) => Math.max(p, 4));
                setLogMessage('Đang khuấy bằng đũa thủy tinh... Phản ứng tỏa nhiệt.');
                setTimeout(() => setIsStirring(false), 700);
              }
            }}
          />
        </div>

        <div className="lab-controls">
          <button
            type="button"
            className="btn btn-secondary"
            disabled={hasThermometer}
            onClick={() => {
              setHasThermometer(true);
              setTemperature(25.0);
              setStep1(2);
              setLogMessage('Đã đo nhiệt độ ban đầu t₁ = t₂ = 25,0 °C.');
            }}
          >
            1. Đặt nhiệt kế (Đo t₁, t₂)
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            disabled={hasNaOH}
            onClick={() => {
              if (!hasThermometer) {
                setLogMessage('Hãy đo nhiệt độ ban đầu trước khi trộn!');
                return;
              }
              setHasNaOH(true);
              setTemperature(28.4);
              setStep1(3);
              setLogMessage('Đã đổ 25 ml NaOH 1M vào 25 ml HCl 1M trong nhiệt lượng kế.');
            }}
          >
            2. Đổ NaOH 1M vào HCl 1M
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            disabled={!hasNaOH}
            onClick={() => {
              setIsStirring(true);
              setTemperature(31.5);
              setStep1(4);
              setLogMessage('Đang khuấy đều bằng đũa thủy tinh (không dùng nhiệt kế để khuấy).');
              setTimeout(() => setIsStirring(false), 700);
            }}
          >
            3. Khuấy bằng đũa thủy tinh
          </button>
          <button
            type="button"
            className="btn btn-success"
            disabled={step1 >= 5}
            onClick={() => {
              if (step1 < 4) {
                setLogMessage('Hãy khuấy đều dung dịch trước khi ghi nhận t₃.');
                return;
              }
              setStep1(5);
              setLogMessage('Đã ghi nhận t₃ = 31,5 °C. Chuyển sang tab Kết quả để tính Q.');
              onCompleteLab?.({ t1: 25.0, t2: 31.5 });
            }}
          >
            4. Ghi nhận t₃
          </button>
        </div>

        <div className="lab-log" role="status" aria-live="polite">
          <strong>Trạng thái:</strong> {logMessage}
        </div>
      </div>

      <InstructionPanel steps={experiment.steps} currentStep={step1} examMode={examMode} />
    </div>
  );

  // --- Exp 02 Handlers ---
  const renderExp02 = () => (
    <div className="lab-workspace">
      <div className="lab-main">
        <div className="lab-toolbar">
          <div className="lab-readout">
            <span className="readout-label">Thí nghiệm:</span>
            <span className="readout-value mono">
              Mẫu {trialIndex + 1}/3 • {elapsed.toFixed(1)} s
            </span>
          </div>
          <div className="lab-toolbar-actions">
            <label className="exam-toggle">
              <input type="checkbox" checked={examMode} onChange={(e) => setExamMode(e.target.checked)} />
              <span>Exam Mode</span>
            </label>
            <button type="button" className="btn btn-secondary btn-sm" onClick={handleReset}>
              Làm lại
            </button>
          </div>
        </div>

        <div className="lab-canvas">
          <ReactionRateSvg
            trialIndex={trialIndex}
            isMixed={isMixed}
            turbidity={turbidity}
            elapsedSeconds={elapsed}
          />
        </div>

        <div className="lab-controls">
          <button
            type="button"
            className="btn btn-secondary"
            disabled={isMixed || trialTimes.length >= 3}
            onClick={() => {
              setIsMixed(true);
              setIsRunning(true);
              setElapsed(0);
              setTurbidity(0);
              setLogMessage(`Đã đổ H₂SO₄ vào bình cầu TN ${trialIndex + 1} và bấm giờ. Quan sát độ đục (S↓).`);
            }}
          >
            1. Đổ axit & Bấm giờ
          </button>
          <button
            type="button"
            className="btn btn-success"
            disabled={!isRunning}
            onClick={() => {
              setIsRunning(false);
              const recorded = elapsed;
              const nextTimes = [...trialTimes, recorded];
              setTrialTimes(nextTimes);
              setLogMessage(`Đã dừng đồng hồ ở ${recorded.toFixed(1)} s cho TN ${trialIndex + 1}.`);
              if (nextTimes.length === 3) {
                onCompleteLab?.({ trialTimes: nextTimes });
              }
            }}
          >
            2. Dừng đồng hồ (Khi đục)
          </button>
          <button
            type="button"
            className="btn btn-primary"
            disabled={isRunning || !isMixed || trialIndex >= 2}
            onClick={() => {
              setTrialIndex((i) => i + 1);
              setIsMixed(false);
              setElapsed(0);
              setTurbidity(0);
              setLogMessage(`Sẵn sàng cho bình cầu TN ${trialIndex + 2}.`);
            }}
          >
            3. Sang mẫu tiếp theo
          </button>
        </div>

        <div className="lab-log" role="status" aria-live="polite">
          <strong>Trạng thái:</strong> {logMessage}
        </div>
      </div>

      <InstructionPanel
        steps={experiment.steps}
        currentStep={trialTimes.length === 3 ? 4 : isMixed ? 3 : 1}
        examMode={examMode}
      />
    </div>
  );

  // --- Exp 03 Handlers (Full Burette Micro-steps) ---
  const isEndpoint = volumeAdded >= 10.0;
  const renderExp03 = () => (
    <div className="lab-workspace">
      <div className="lab-main">
        <div className="lab-toolbar">
          <div className="lab-readout">
            <span className="readout-label">V NaOH:</span>
            <span className="readout-value mono">{volumeAdded.toFixed(1)} ml</span>
          </div>
          <div className="lab-toolbar-actions">
            <label className="exam-toggle">
              <input type="checkbox" checked={examMode} onChange={(e) => setExamMode(e.target.checked)} />
              <span>Exam Mode</span>
            </label>
            <button type="button" className="btn btn-secondary btn-sm" onClick={handleReset}>
              Làm lại
            </button>
          </div>
        </div>

        <div className="lab-canvas">
          <TitrationSvg
            isClamped={isClamped}
            isStopcockClosed={isStopcockClosed}
            hasFunnel={hasFunnel}
            buretteLevel={buretteLevel}
            hasAirBubble={hasAirBubble}
            isDripping={isDripping}
            meniscusAtZero={meniscusAtZero}
            hasHCl={hasHCl}
            hasIndicator={hasIndicator}
            isEndpoint={isEndpoint}
            volumeAdded={volumeAdded}
          />
        </div>

        <div className="lab-controls">
          <button
            type="button"
            className="btn btn-secondary"
            disabled={isRinsed}
            onClick={() => {
              setIsRinsed(true);
              setTStep(2);
              setLogMessage('Đã tráng buret bằng nước cất và NaOH 0,1M.');
            }}
          >
            1. Tráng buret
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            disabled={!isRinsed || (isClamped && isStopcockClosed)}
            onClick={() => {
              setIsClamped(true);
              setIsStopcockClosed(true);
              setTStep(3);
              setLogMessage('Đã kẹp buret thẳng đứng lên giá đỡ và đóng khóa buret.');
            }}
          >
            2. Kẹp giá & Đóng khóa
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            disabled={!isStopcockClosed || buretteLevel > 0}
            onClick={() => {
              setHasFunnel(true);
              setBuretteLevel(95);
              setTStep(4);
              setLogMessage('Đã đặt phễu cuống ngắn và rót NaOH 0,1M vào buret.');
            }}
          >
            3. Đặt phễu & Rót NaOH
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            disabled={buretteLevel === 0 || meniscusAtZero}
            onClick={() => {
              setHasAirBubble(false);
              setHasFunnel(false);
              setMeniscusAtZero(true);
              setBuretteLevel(90);
              setTStep(5);
              setLogMessage('Đã đuổi hết bọt khí, nhấc phễu và chỉnh đáy vòm khum về vạch 0.');
            }}
          >
            4. Đuổi khí & Chỉnh vạch 0
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            disabled={!meniscusAtZero || (hasHCl && hasIndicator)}
            onClick={() => {
              setHasHCl(true);
              setHasIndicator(true);
              setTStep(6);
              setLogMessage('Đã lấy 10 ml HCl vào erlen và thêm 2 giọt phenolphtalein.');
            }}
          >
            5. Lấy HCl + Chỉ thị
          </button>
          <button
            type="button"
            className="btn btn-primary"
            disabled={!hasIndicator || isEndpoint}
            onClick={() => {
              setIsDripping(true);
              setTimeout(() => setIsDripping(false), 250);
              const nextVol = Number((volumeAdded + 2.0).toFixed(1));
              setVolumeAdded(nextVol);
              setBuretteLevel((lvl) => Math.max(10, lvl - 8));
              if (nextVol >= 10.0) {
                setTStep(7);
                setLogMessage('Dung dịch chuyển sang màu hồng nhạt bền! Đã đạt điểm kết thúc tại V = 10,0 ml.');
                onCompleteLab?.({ vNaOH: nextVol });
              } else {
                setLogMessage(`Đang nhỏ từng giọt NaOH... Đã dùng ${nextVol.toFixed(1)} ml.`);
              }
            }}
          >
            6. Nhỏ NaOH (+2 ml)
          </button>
        </div>

        <div className="lab-log" role="status" aria-live="polite">
          <strong>Trạng thái:</strong> {logMessage}
        </div>
      </div>

      <InstructionPanel steps={TITRATION_STEPS} currentStep={tStep} examMode={examMode} />
    </div>
  );

  if (experiment.id === 'exp-01') return renderExp01();
  if (experiment.id === 'exp-02') return renderExp02();
  return renderExp03();
}
