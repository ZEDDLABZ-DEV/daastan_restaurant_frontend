import React, { useEffect, useState } from 'react';
import { roomsApi } from '../../lib/api/rooms';
import { AdminLayout } from '../../components/layout/AdminLayout';
import { Button } from '../../components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '../../components/ui/dialog';
import { Input } from '../../components/ui/input';
import { toast } from 'sonner';

export default function RoomPage() {
  const [rooms, setRooms] = useState([]);
  const [roomTypes, setRoomTypes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [addEditDialogOpen, setAddEditDialogOpen] = useState(false);
  const [addEditTypeDialogOpen, setAddEditTypeDialogOpen] = useState(false);
  const [currentRoom, setCurrentRoom] = useState(null);
  const [currentType, setCurrentType] = useState(null);
  const [form, setForm] = useState({ roomNumber: '', typeId: '', status: 'AVAILABLE' });
  const [typeForm, setTypeForm] = useState({ name: '', description: '' });

  const fetchData = async () => {
    setLoading(true);
    try {
      const [roomsData, typesData] = await Promise.all([
        roomsApi.getRooms(),
        roomsApi.getRoomTypes(),
      ]);
      setRooms(roomsData);
      setRoomTypes(typesData);
    } catch (err) {
      toast.error('Failed to load rooms or types');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  // Room Type CRUD
  const handleAddEditType = async () => {
    try {
      if (currentType) {
        // No edit for type in backend, so just delete and re-add
        await roomsApi.deleteRoomType(currentType.id);
        await roomsApi.createRoomType(typeForm);
        toast.success('Room type updated');
      } else {
        await roomsApi.createRoomType(typeForm);
        toast.success('Room type created');
      }
      setAddEditTypeDialogOpen(false);
      setTypeForm({ name: '', description: '' });
      setCurrentType(null);
      fetchData();
    } catch {
      toast.error('Failed to save room type');
    }
  };
  const handleDeleteType = async (id: number) => {
    try {
      await roomsApi.deleteRoomType(id);
      toast.success('Room type deleted');
      fetchData();
    } catch {
      toast.error('Failed to delete room type');
    }
  };

  // Room CRUD
  const handleAddEditRoom = async () => {
    try {
      if (currentRoom) {
        await roomsApi.updateRoom(currentRoom.id, form);
        toast.success('Room updated');
      } else {
        await roomsApi.createRoom(form);
        toast.success('Room created');
      }
      setAddEditDialogOpen(false);
      setForm({ roomNumber: '', typeId: '', status: 'AVAILABLE' });
      setCurrentRoom(null);
      fetchData();
    } catch {
      toast.error('Failed to save room');
    }
  };
  const handleDeleteRoom = async (id: number) => {
    try {
      await roomsApi.deleteRoom(id);
      toast.success('Room deleted');
      fetchData();
    } catch {
      toast.error('Failed to delete room');
    }
  };

  return (
    <AdminLayout>
      <div className="flex flex-col gap-8 p-4">
        <h2 className="text-2xl font-bold">Room Management</h2>
        <div>
          <div className="flex justify-between items-center mb-2">
            <h3 className="text-lg font-semibold">Room Types</h3>
            <Button onClick={() => { setAddEditTypeDialogOpen(true); setCurrentType(null); setTypeForm({ name: '', description: '' }); }}>Add Room Type</Button>
          </div>
          <ul className="mb-4">
            {roomTypes.map((type: any) => (
              <li key={type.id} className="flex items-center gap-2">
                <span>{type.name} {type.description && <span className="text-xs text-gray-500">({type.description})</span>}</span>
                <Button size="sm" variant="outline" onClick={() => { setCurrentType(type); setTypeForm(type); setAddEditTypeDialogOpen(true); }}>Edit</Button>
                <Button size="sm" variant="destructive" onClick={() => handleDeleteType(type.id)}>Delete</Button>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <div className="flex justify-between items-center mb-2">
            <h3 className="text-lg font-semibold">Rooms</h3>
            <Button onClick={() => { setAddEditDialogOpen(true); setCurrentRoom(null); setForm({ roomNumber: '', typeId: '', status: 'AVAILABLE' }); }}>Add Room</Button>
          </div>
          <ul>
            {rooms.map((room: any) => (
              <li key={room.id} className="flex items-center gap-2">
                <span>Room {room.roomNumber} - {room.type?.name} [{room.status}]</span>
                <Button size="sm" variant="outline" onClick={() => { setCurrentRoom(room); setForm({ roomNumber: room.roomNumber, typeId: room.typeId, status: room.status }); setAddEditDialogOpen(true); }}>Edit</Button>
                <Button size="sm" variant="destructive" onClick={() => handleDeleteRoom(room.id)}>Delete</Button>
              </li>
            ))}
          </ul>
        </div>
      </div>
      {/* Room Type Dialog */}
      <Dialog open={addEditTypeDialogOpen} onOpenChange={setAddEditTypeDialogOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{currentType ? 'Edit Room Type' : 'Add Room Type'}</DialogTitle></DialogHeader>
          <div className="flex flex-col gap-2">
            <Input placeholder="Name" value={typeForm.name} onChange={e => setTypeForm(f => ({ ...f, name: e.target.value }))} />
            <Input placeholder="Description" value={typeForm.description} onChange={e => setTypeForm(f => ({ ...f, description: e.target.value }))} />
          </div>
          <DialogFooter>
            <Button onClick={() => setAddEditTypeDialogOpen(false)} variant="outline">Cancel</Button>
            <Button onClick={handleAddEditType}>{currentType ? 'Update' : 'Create'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      {/* Room Dialog */}
      <Dialog open={addEditDialogOpen} onOpenChange={setAddEditDialogOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{currentRoom ? 'Edit Room' : 'Add Room'}</DialogTitle></DialogHeader>
          <div className="flex flex-col gap-2">
            <Input placeholder="Room Number" value={form.roomNumber} onChange={e => setForm(f => ({ ...f, roomNumber: e.target.value }))} />
            <select className="border rounded p-2" value={form.typeId} onChange={e => setForm(f => ({ ...f, typeId: e.target.value }))}>
              <option value="">Select Type</option>
              {roomTypes.map((type: any) => (
                <option key={type.id} value={type.id}>{type.name}</option>
              ))}
            </select>
            <select className="border rounded p-2" value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value }))}>
              <option value="AVAILABLE">AVAILABLE</option>
              <option value="OCCUPIED">OCCUPIED</option>
              <option value="MAINTENANCE">MAINTENANCE</option>
            </select>
          </div>
          <DialogFooter>
            <Button onClick={() => setAddEditDialogOpen(false)} variant="outline">Cancel</Button>
            <Button onClick={handleAddEditRoom}>{currentRoom ? 'Update' : 'Create'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
} 