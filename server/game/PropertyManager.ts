import { Server, Socket } from "socket.io";
import { room } from "../server";
import { toPublicRoom } from "../lobby/toPublicRoom";

type ExistPropertyModel = {
  roomId: string;
  playerId: string;
  cardExistId: string;
  cardId: string;
  toWhere: string;
};

export const PropertyManager = (io: Server, socket: Socket) => {
  socket.on("place-exist-property", (data: ExistPropertyModel, callBack) => {
    const targetRoom = room.get(data.roomId);
    const targetPlayer = targetRoom?.players.find((p) => p.id === data.playerId);

    if (!targetRoom) {
      console.log(targetRoom);

      return callBack({
        success: false,
        message: "Room does not exist",
      });
    }

    if (!targetPlayer) {
      return callBack({
        success: false,
        message: "This player doesn't exist",
      });
    }

    const cardIndex = targetPlayer.hand.findIndex((c) => c.id === data.cardId);

    if (!cardIndex) {
      return callBack({
        success: false,
        message: "This card not exist on your hand.",
      });
    }

    const targetPlayerProperties = targetPlayer.properties.findIndex((p) =>
      p.some((c) => c.id === data.cardExistId),
    );

    if (!targetPlayerProperties) {
      return callBack({
        success: false,
        message: "This card not exist on your properties.",
      });
    }

    if (
      targetPlayer.hand[cardIndex].type === "property" &&
      targetPlayer.hand[cardIndex].isWildcard
    ) {
      targetPlayer.properties[targetPlayerProperties].push(targetPlayer.hand[cardIndex]);
      targetPlayer.hand.splice(cardIndex, 1);
    }

    // Primary color
    const propertyPrimaryColorFromHand = targetPlayer.hand[cardIndex].color;
    // Secondary color
    const propertySecondaryColorFromHand = targetPlayer.hand[cardIndex].secondaryColor;
    // Primary color from hand to find same primary property color
    const propertyPrimaryColorFromProperties = targetPlayer.properties.find((p) =>
      p.some((c) => c.color === propertyPrimaryColorFromHand),
    );
    // Secondary color from hand to find same secondary property color
    const propertySecondaryColorFromProperties = targetPlayer.properties.find((p) =>
      p.some((c) => c.secondaryColor === propertySecondaryColorFromHand),
    );
    // Check if primary or secondary is match from hand to player properties
    if (propertyPrimaryColorFromProperties || propertySecondaryColorFromProperties) {
      // Checks if the card has no secondary colors, return
      if (propertySecondaryColorFromProperties === undefined || null) {
        return;
      } else if (propertyPrimaryColorFromProperties || propertySecondaryColorFromProperties) {
        targetPlayer.properties[targetPlayerProperties].push(targetPlayer.hand[cardIndex]);
        targetPlayer.hand.splice(cardIndex, 1);
      }
    }

    console.log(targetPlayerProperties);
    io.to(targetPlayer.id).emit("your-hand", targetPlayer.hand);
    io.to(data.roomId).emit("room-updated", {
      id: data.roomId,
      room: toPublicRoom(targetRoom),
      success: true,
    });
  });
};
