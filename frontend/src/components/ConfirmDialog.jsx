import { Modal } from "@/components/Modal";
import { Button } from "@/components/Button";
export const ConfirmDialog = ({ open, onClose, onConfirm, title, description, confirmLabel = "Confirm", loading, danger, }) => (<Modal open={open} onClose={onClose} title={title} description={description} size="sm" footer={<>
        <Button variant="secondary" onClick={onClose} disabled={loading}>
          Cancel
        </Button>
        <Button variant={danger ? "danger" : "primary"} onClick={onConfirm} loading={loading}>
          {confirmLabel}
        </Button>
      </>}/>);
