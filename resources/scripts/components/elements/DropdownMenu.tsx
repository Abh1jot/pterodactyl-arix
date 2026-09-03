import React, { createRef } from 'react';
import styled from 'styled-components/macro';
import tw from 'twin.macro';
import Fade from '@/components/elements/Fade';
import Portal from '@/components/elements/Portal';

interface Props {
    children: React.ReactNode;
    sideBar?: boolean;
    renderToggle: (onClick: (e: React.MouseEvent<any, MouseEvent>) => void) => React.ReactChild;
}

export const DropdownButtonRow = styled.button<{ danger?: boolean }>`
    ${tw`p-2 flex items-center rounded w-full text-neutral-200 gap-2 text-sm`};
    transition: 150ms all ease;

    &:hover {
        ${(props) => (props.danger ? tw`text-red-200 bg-red-700` : tw`text-neutral-100 bg-neutral-500`)};
    }
`;

export const DropdownLinkRow = styled.a<{ danger?: boolean }>`
    ${tw`p-2 flex items-center rounded w-full text-neutral-200 gap-2 text-sm`};
    transition: 150ms all ease;

    & > svg {
        ${tw`text-gray-300`};
    }

    &:hover {
        ${(props) => (props.danger ? tw`text-red-200 bg-red-700` : tw`text-neutral-100 bg-neutral-500`)};

        & > svg {
            ${(props) => (props.danger ? tw`text-red-300` : tw`text-neutral-200`)};
        }
    }
`;

interface State {
    posX: number;
    posY: number;
    visible: boolean;
}

class DropdownMenu extends React.PureComponent<Props, State> {
    menu = createRef<HTMLDivElement>();

    state: State = {
        posX: 0,
        posY: 0,
        visible: false,
    };

    componentWillUnmount() {
        this.removeListeners();
    }

    componentDidUpdate(prevProps: Readonly<Props>, prevState: Readonly<State>) {
        const menu = this.menu.current;

        if (this.state.visible && !prevState.visible && menu) {
            document.addEventListener('click', this.windowListener);
            document.addEventListener('touchstart', this.touchListener, { passive: true });
            document.addEventListener('contextmenu', this.contextMenuListener);
            window.addEventListener('resize', this.closeListener);
            window.addEventListener('scroll', this.closeListener, true);

            const menuWidth = menu.clientWidth || 192;
            const menuHeight = menu.clientHeight || 150;
            const screenWidth = window.innerWidth;
            const screenHeight = window.innerHeight;

            let left = this.state.posX;
            // Ensure dropdown doesn't overflow right edge
            if (left + menuWidth > screenWidth - 12) {
                left = screenWidth - menuWidth - 12;
            }
            // Ensure dropdown doesn't overflow left edge (critical for mobile)
            if (left < 12) {
                left = 12;
            }

            let top = this.state.posY;
            // If overflowing bottom, flip upwards
            if (top + menuHeight > screenHeight - 12) {
                top = Math.max(12, this.state.posY - menuHeight - 35);
            }

            menu.style.left = `${Math.round(left)}px`;
            menu.style.top = `${Math.round(top)}px`;
        }

        if (!this.state.visible && prevState.visible) {
            this.removeListeners();
        }
    }

    removeListeners = () => {
        document.removeEventListener('click', this.windowListener);
        document.removeEventListener('touchstart', this.touchListener);
        document.removeEventListener('contextmenu', this.contextMenuListener);
        window.removeEventListener('resize', this.closeListener);
        window.removeEventListener('scroll', this.closeListener, true);
    };

    closeListener = () => {
        if (this.state.visible) {
            this.setState({ visible: false });
        }
    };

    touchListener = (e: TouchEvent) => {
        const menu = this.menu.current;
        if (!this.state.visible || !menu) return;
        if (e.target && (e.target === menu || menu.contains(e.target as Node))) {
            return;
        }
        this.setState({ visible: false });
    };

    onClickHandler = (e: React.MouseEvent<any, MouseEvent>) => {
        e.preventDefault();
        e.stopPropagation();

        const target = e.currentTarget as HTMLElement;
        const rect = target.getBoundingClientRect();
        const menuWidth = 192;

        // Default: align right edge of menu with right edge of button
        let posX = rect.right - menuWidth;
        let posY = rect.bottom + 6;

        this.setState((s) => ({
            posX: !s.visible ? posX : s.posX,
            posY: !s.visible ? posY : s.posY,
            visible: !s.visible,
        }));
    };

    contextMenuListener = () => this.setState({ visible: false });

    windowListener = (e: MouseEvent) => {
        const menu = this.menu.current;

        if (e.button === 2 || !this.state.visible || !menu) {
            return;
        }

        if (e.target === menu || menu.contains(e.target as Node)) {
            return;
        }

        this.setState({ visible: false });
    };

    render() {
        return (
            <div>
                {this.props.renderToggle(this.onClickHandler)}
                <Portal>
                    <Fade timeout={150} in={this.state.visible} unmountOnExit>
                        <div
                            ref={this.menu}
                            onClick={(e) => {
                                e.stopPropagation();
                                this.setState({ visible: false });
                            }}
                            style={{ width: '12rem' }}
                            className={`fixed bg-neutral-800/95 backdrop-blur-md p-2 rounded-xl border border-neutral-600/80 shadow-2xl text-neutral-200 z-[9999] ${
                                this.props.sideBar ? '!left-10 !bottom-[3.5rem] !top-[auto] !fixed !z-[9999]' : ''
                            }`}
                        >
                            {this.props.children}
                        </div>
                    </Fade>
                </Portal>
            </div>
        );
    }
}

export default DropdownMenu;
