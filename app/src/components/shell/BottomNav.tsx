import { IonFooter, IonIcon } from "@ionic/react";
import { menuController } from "@ionic/core/components";
import { menuOutline } from "ionicons/icons";
import { FC } from "react";
import { useHistory, useLocation } from "react-router-dom";
import { primaryNav, secondaryNav } from "./nav";

const BottomNav: FC = () => {
  const history = useHistory();
  const { pathname } = useLocation();
  const moreActive = secondaryNav.some((i) => i.url === pathname);

  return (
    <IonFooter className="bs-dock-wrap ion-no-border">
      <nav className="bs-dock" aria-label="Main">
        {primaryNav.map((item) => (
          <button
            key={item.url}
            type="button"
            aria-current={pathname === item.url ? "page" : undefined}
            onClick={() => pathname !== item.url && history.push(item.url)}
          >
            <IonIcon icon={item.icon} aria-hidden="true" />
            <span>{item.label}</span>
          </button>
        ))}
        <button type="button" aria-current={moreActive ? "page" : undefined} onClick={() => menuController.open("open-menu")}>
          <IonIcon icon={menuOutline} aria-hidden="true" />
          <span>Menu</span>
        </button>
      </nav>
    </IonFooter>
  );
};

export default BottomNav;
