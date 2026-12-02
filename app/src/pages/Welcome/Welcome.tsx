import { SignInButton } from "@clerk/clerk-react";
import { CheckboxCustomEvent, IonButton, IonCheckbox, IonContent, IonPage } from "@ionic/react";
import { FC, useRef, useState } from "react";
import Terms from "../../components/Terms/Terms";
import BrandMark from "../../components/shell/BrandMark";
import RackSection from "../Dashboard/RackSection";
import "../Dashboard/Dashboard.css";
import "./Welcome.css";

const features = [
    { title: "Both drawers at a glance", detail: "Temperature, humidity, substrate moisture and ammonia, drawn where each sensor sits." },
    { title: "Out of range turns red", detail: "You get an alert the moment a reading leaves its range." },
    { title: "Take over when you need to", detail: "Automatic runs the fans, heater, humidifier and pump. Switch to manual and do it yourself." },
];

const now = Date.now();
const sample = {
    "Drawer 1": { temperature: 29.4, humidity: 64.2, leftSubstrate: 68, centerSubstrate: 64, rightSubstrate: 71, ammonia: 27.4, updatedAt: now },
    "Drawer 2": { temperature: 29.8, humidity: 66.1, leftSubstrate: null, centerSubstrate: null, rightSubstrate: null, ammonia: null, updatedAt: now },
};
const sampleControls = { "Drawer 1": { Fan: true }, "Drawer 2": { Humidifier: true } };

const Welcome: FC = () => {
    const [showTerms, setShowTerms] = useState(false);
    const [isTouched, setIsTouched] = useState<boolean>(false);
    const [isValid, setIsValid] = useState<boolean | undefined>();
    const agreeRef = useRef<HTMLIonCheckboxElement>(null);

    const validateCheckbox = (event: CheckboxCustomEvent<{ checked: boolean }>) => {
        setIsTouched(true);
        setIsValid(event.detail.checked);
    };

    return (
        <IonPage className="welcome-page">
            <IonContent fullscreen>
                <div className="welcome-shell">
                    <section className="welcome-intro">
                        <div className="welcome-brand">
                            <BrandMark size={40} />
                            <span>BSFLY</span>
                        </div>
                        <h1>Watch your larvae drawers from your phone.</h1>
                        <ul className="welcome-features">
                            {features.map((feature) => (
                                <li key={feature.title} className="welcome-feature">
                                    <strong>{feature.title}</strong>
                                    <span>{feature.detail}</span>
                                </li>
                            ))}
                        </ul>
                    </section>

                    <section className="welcome-cta" aria-label="Sign in">
                        <IonCheckbox
                            ref={agreeRef}
                            className={`terms-checkbox ${isValid ? 'ion-valid' : ''} ${isValid === false ? 'ion-invalid' : ''} ${isTouched ? 'ion-touched' : ''}`}
                            helperText="Agree to the terms before continuing"
                            errorText="You must agree to the terms to continue"
                            onIonChange={(event) => {
                                validateCheckbox(event);
                                setShowTerms(true);
                            }}
                            labelPlacement="end"
                        >
                            I agree to the terms and conditions
                        </IonCheckbox>

                        {(showTerms && isValid) && (
                            <Terms isOpen={showTerms} onClose={() => setShowTerms(false)} />
                        )}

                        <SignInButton mode="modal">
                            <IonButton disabled={!isValid} expand="block" size="large" className="signin-button">
                                Sign in
                            </IonButton>
                        </SignInButton>
                    </section>

                    <aside className="welcome-preview" aria-label="Example rack drawing">
                        <p className="preview-note">Example · sample values, not your farm</p>
                        <div className="preview-frame" inert>
                            <RackSection
                                readings={sample}
                                controls={sampleControls}
                                canControl={false}
                                lockReason={null}
                                busy={null}
                                stale={false}
                                light={{ on: true, label: "6 h 20 min left", onOpen: () => undefined }}
                                onToggle={() => undefined}
                            />
                        </div>
                    </aside>

                    <footer className="welcome-footer">
                        <p>© {new Date().getFullYear()} Black Soldier Fly IoT</p>
                    </footer>
                </div>
            </IonContent>
        </IonPage>
    );
};

export default Welcome;
